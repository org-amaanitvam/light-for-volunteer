
import {
  ShieldCheck,
  HeartHandshake,
  Users,
  AlertTriangle,
  ClipboardCheck,
  Building2,
  Baby,
  Mail,
  Phone,
  Siren,
} from "lucide-react";

const sections = [
  {
    number: "01",
    title: "Commitment",
    icon: HeartHandshake,
    content: (
      <p>
        Light for Volunteer promotes respectful, inclusive and safe
        volunteering. Volunteers, applicants, organisation representatives
        and programme coordinators are expected to follow this Code.
      </p>
    ),
  },
  {
    number: "02",
    title: "Respect and Inclusion",
    icon: Users,
    content: (
      <p>
        Treat everyone with dignity; avoid discrimination, harassment,
        bullying, intimidation or abuse; respect personal boundaries; and
        communicate professionally.
      </p>
    ),
  },
  {
    number: "03",
    title: "Prohibited Conduct",
    icon: AlertTriangle,
    content: (
      <>
        <p>Prohibited conduct includes:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Sexual harassment or unwanted physical contact.</li>
          <li>Threats or violence.</li>
          <li>Fraud or impersonation.</li>
          <li>Falsification of documents.</li>
          <li>Unauthorised collection or sharing of personal information.</li>
          <li>Exploitation of volunteers or beneficiaries.</li>
          <li>Misuse of funds or donations.</li>
          <li>Unlawful activity.</li>
        </ul>
      </>
    ),
  },
  {
    number: "04",
    title: "Volunteer Responsibilities",
    icon: ClipboardCheck,
    content: (
      <>
        <p>Volunteers are expected to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Follow authorised programme instructions.</li>
          <li>Attend responsibly.</li>
          <li>Inform coordinators about absence.</li>
          <li>Protect confidential information.</li>
          <li>Avoid unauthorised commitments on behalf of an organisation.</li>
          <li>Report safety concerns promptly.</li>
        </ul>
      </>
    ),
  },
  {
    number: "05",
    title: "Organisation Responsibilities",
    icon: Building2,
    content: (
      <>
        <p>Organisations should:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Provide clear activity details and supervision.</li>
          <li>Explain duties and hours.</li>
          <li>Disclose paid/unpaid status.</li>
          <li>Maintain appropriate safety arrangements.</li>
          <li>Avoid exploitative practices.</li>
          <li>Provide a complaint channel.</li>
          <li>Respect volunteer privacy.</li>
        </ul>
      </>
    ),
  },
  {
    number: "06",
    title: "Child Safeguarding",
    icon: Baby,
    content: (
      <p>
        Activities involving children must prioritise safety, dignity and
        well-being. Organisations must provide appropriate supervision,
        obtain parental/guardian consent where required, follow
        child-protection laws, avoid unsafe or prohibited one-to-one
        situations, and obtain appropriate permission before using
        children&apos;s images or personal details. Volunteers must not engage
        in inappropriate communication, contact or private interactions
        with children.
      </p>
    ),
  },
  {
    number: "07",
    title: "Reporting and Consequences",
    icon: ShieldCheck,
    content: (
      <>
        <p>
          Report concerns to{" "}
          <a
            href="mailto:contactus@amaanitvam.org"
            className="font-medium text-blue-600 hover:underline"
          >
            contactus@amaanitvam.org
          </a>{" "}
          or{" "}
          <a
            href="mailto:admin@lightforvolunteer.org"
            className="font-medium text-blue-600 hover:underline"
          >
            admin@lightforvolunteer.org
          </a>{" "}
          with relevant details.
        </p>
        <p className="mt-3">
          The Platform may warn, remove from an activity, suspend or
          terminate accounts, remove listings or verification, or refer
          matters to authorities where appropriate.
        </p>
      </>
    ),
  },
];

export default function SafetyAndConductPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-800 sm:px-6 lg:py-16">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-800 to-blue-600 px-6 py-10 text-white shadow-lg sm:px-10">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-white/15">
            <ShieldCheck size={30} />
          </div>

          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-100">
            Light for Volunteer
          </p>

          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            Volunteer Safety &amp; Code of Conduct
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
            Building Humanity Together. Every Volunteer Matters.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-xs text-blue-100 sm:text-sm">
            <span className="rounded-full bg-white/15 px-4 py-2">
              Effective Date: 26 November 2026
            </span>
            <span className="rounded-full bg-white/15 px-4 py-2">
              Last Updated: 26 November 2026
            </span>
          </div>
        </header>

        <div className="mb-8 rounded-xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <HeartHandshake
              className="mt-1 shrink-0 text-blue-700"
              size={23}
            />
            <div>
              <h2 className="font-semibold text-slate-900">
                Our Commitment to Safety
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                This Code sets out the expected conduct and responsibilities
                of volunteers, applicants, organisation representatives and
                programme coordinators participating through Light for
                Volunteer.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <section
                key={section.number}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-7"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Icon size={22} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold tracking-wider text-blue-600">
                      SECTION {section.number}
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
                      {section.title}
                    </h2>
                  </div>
                </div>

                <div className="text-sm leading-7 text-slate-600 sm:text-base">
                  {section.content}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Siren className="mt-1 shrink-0 text-red-600" size={24} />
            <div>
              <h2 className="font-semibold text-red-900">
                Emergency Assistance
              </h2>
              <p className="mt-2 text-sm leading-7 text-red-800">
                For immediate danger in India, contact emergency services at{" "}
                <a
                  href="tel:112"
                  className="font-bold underline underline-offset-2"
                >
                  112
                </a>{" "}
                without waiting for the Platform.
              </p>
            </div>
          </div>
        </div>

        <section className="mt-8 rounded-xl bg-slate-900 p-6 text-white sm:p-8">
          <h2 className="text-xl font-semibold">
            Reporting Safety Concerns
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            Report concerns with relevant details through either of the
            official contact channels below.
          </p>

          <div className="mt-5 space-y-4">
            <a
              href="mailto:contactus@amaanitvam.org"
              className="flex items-center gap-3 text-sm text-blue-200 hover:text-white"
            >
              <Mail size={19} />
              contactus@amaanitvam.org
            </a>

            <a
              href="mailto:admin@lightforvolunteer.org"
              className="flex items-center gap-3 text-sm text-blue-200 hover:text-white"
            >
              <Mail size={19} />
              admin@lightforvolunteer.org
            </a>

            <a
              href="tel:+919899923266"
              className="flex items-center gap-3 text-sm text-blue-200 hover:text-white"
            >
              <Phone size={19} />
              +91 9899923266
            </a>
          </div>
        </section>

        <footer className="mt-10 border-t border-slate-200 pt-6 text-center">
          <p className="font-semibold text-slate-700">
            Light for Volunteer
          </p>
          <p className="mt-1 text-sm text-slate-500">
            An initiative of Amaanitvam Foundation India
          </p>
          <a
            href="https://www.lightforvolunteer.org"
            className="mt-2 inline-block text-sm text-blue-600 hover:underline"
          >
            www.lightforvolunteer.org
          </a>
          <p className="mt-3 text-xs text-slate-400">
            Building Humanity Together. Every Volunteer Matters.
          </p>
        </footer>
      </div>
    </main>
  );
}
