
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { discoveryPages } from "@/lib/discovery";

type PageProps = {
  params: Promise<{ slug: string }>;
};

type CityDrive = {
  id: string;
  title: string;
  description: string;
  city?: string;
  org?: string;
};

export function generateStaticParams() {
  return discoveryPages.map(({ slug }) => ({ slug }));
}

async function getPage(params: PageProps["params"]) {
  const { slug } = await params;

  const page = discoveryPages.find((entry) => entry.slug === slug);

  if (!page) notFound();

  return page;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const page = await getPage(params);

  return {
    title: `${page.title} | Light for Volunteer`,
    description: page.description,
  };
}

async function loadDrives(query: string): Promise<CityDrive[] | null> {
  const api =
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:3001/api"
      : "");

  if (!api) return null;

  try {
    const response = await fetch(
      `${api.replace(/\/+$/, "")}/opportunities?${query}&limit=12`,
      {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) return null;

    const result = (await response.json()) as {
      data: CityDrive[];
    };

    return result.data;
  } catch {
    return null;
  }
}

export default async function CityVolunteeringPage({
  params,
}: PageProps) {
  const page = await getPage(params);

  const filters = new URLSearchParams({
    city: page.city,
  });

  if ("category" in page) {
    filters.set("category", page.category);
  }

  const drives = await loadDrives(filters.toString());

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      <header>
        <h1 className="text-3xl font-bold text-sky-950 sm:text-4xl">
          {page.title}
        </h1>

        <p lang="or" className="mt-2 font-medium text-slate-700">
          {page.odiaTitle}
        </p>

        <p className="mt-3 text-slate-700">
          {page.description}
        </p>
      </header>

      <section
        aria-labelledby="city-drives"
        className="space-y-4"
      >
        <h2
          id="city-drives"
          className="text-xl font-semibold text-slate-900"
        >
          Active drives
        </h2>

        {drives?.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {drives.map((drive) => (
              <li
                key={drive.id}
                className="rounded-xl border border-sky-100 bg-white p-5"
              >
                <Link
                  href={`/opportunities/${drive.id}`}
                  className="font-semibold text-sky-800 hover:underline"
                >
                  {drive.title}
                </Link>

                {drive.org && (
                  <p className="mt-1 text-sm text-slate-600">
                    {drive.org}
                  </p>
                )}

                <p className="mt-2 line-clamp-3 text-sm text-slate-700">
                  {drive.description}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-700">
            {drives
              ? "There are no active drives for this search right now."
              : "Live listings are temporarily unavailable here."}
          </p>
        )}

        <Link
          href={`/opportunities?${filters}`}
          className="inline-block font-semibold text-sky-800 hover:underline"
        >
          Browse matching opportunities
        </Link>
      </section>
    </div>
  );
}
