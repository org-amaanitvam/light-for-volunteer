
import {
  ShieldCheck,
  Building2,
  FileCheck,
  BriefcaseBusiness,
  Users,
  ExternalLink,
  Mail,
  Phone,
  Info,
} from "lucide-react";

const sections = [
  {
    number: "01",
    title: "Platform Role",
    icon: Building2,
    content: (
      <p>
        Light for Volunteer is an initiative of Amaanitvam Foundation India
        and is intended to connect volunteers, students, interns, fellows
        and individuals with NGOs, non-profit organisations and other
        social-impact organisations.
      </p>
    ),
  },
  {
    number: "02",
    title: "Third-Party Organisations",
    icon: Users,
    content: (
      <p>
        Organisations and opportunities may be submitted by third parties.
        Although the Platform may review information or documents, it does
        not guarantee the accuracy, completeness, legality or continued
        validity of every listing. Users should independently verify
        information before participating.
      </p>
    ),
  },
  {
    number: "03",
    title: "Verification Disclaimer",
    icon: FileCheck,
    content: (
      <p>
        A verification status means certain information or documents have
        been reviewed under the Platform&apos;s process. It is not
        government endorsement, financial audit, legal certification or a
        guarantee of an organisation&apos;s conduct.
      </p>
    ),
  },
  {
    number: "04",
    title: "Opportunities and Outcomes",
    icon: BriefcaseBusiness,
    content: (
      <p>
        The Platform does not guarantee selection, employment, internship
        completion, stipend, certificate, recommendation letter or any
        particular outcome. These depend on the relevant organisation and
        opportunity terms.
      </p>
    ),
  },
  {
    number: "05",
    title: "Independent Relationships and Safety",
    icon: ShieldCheck,
    content: (
      <p>
        Unless expressly stated otherwise, the Platform is a connecting
        and information service and is not automatically the employer,
        supervisor, legal representative or contracting party of an
        organisation or volunteer. Users should exercise reasonable care
        before attending activities or sharing information and report
        suspicious or unsafe conduct.
      </p>
    ),
  },
  {
    number: "06",
    title: "External Links and Liability",
    icon: ExternalLink,
    content: (
      <p>
        External links are provided for convenience; the Platform is not
        responsible for third-party content, security or practices.
        Nothing in this Disclaimer excludes responsibility or liability
        that cannot be excluded under applicable law.
      </p>
    ),
  },
];

export default function DisclaimerPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-800 sm:px-6 lg:py-16">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-800 to-blue-600 px-6 py-10 text-white shadow-lg sm:px-10">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-white/15">
            <Info size={30} />
          </div>

          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-100">
            Light for Volunteer
          </p>

          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            Disclaimer
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
            Important information about the Platform, third-party
            organisations, verification and user responsibilities.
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

        <section className="mb-8 rounded-xl border border-blue-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <Info className="mt-1 shrink-0 text-blue-700" size={24} />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Important Information
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">
                Please read this Disclaimer carefully before using Light
                for Volunteer or participating in opportunities listed
                through the Platform.
              </p>
            </div>
          </div>
        </section>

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

        <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Mail size={22} />
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wider text-blue-600">
                SECTION 07
              </p>
              <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
                Contact
              </h2>
            </div>
          </div>

          <p className="text-sm leading-7 text-slate-600 sm:text-base">
            Light for Volunteer, an initiative of Amaanitvam Foundation
            India.
          </p>

          <div className="mt-5 space-y-4">
            <a
              href="mailto:contactus@amaanitvam.org"
              className="flex items-center gap-3 text-sm font-medium text-blue-700 hover:underline"
            >
              <Mail size={19} />
              contactus@amaanitvam.org
            </a>

            <a
              href="mailto:admin@lightforvolunteer.org"
              className="flex items-center gap-3 text-sm font-medium text-blue-700 hover:underline"
            >
              <Mail size={19} />
              admin@lightforvolunteer.org
            </a>

            <a
              href="tel:+919899923266"
              className="flex items-center gap-3 text-sm font-medium text-blue-700 hover:underline"
            >
              <Phone size={19} />
              +91 9899923266
            </a>
          </div>
        </section>

        <section className="mt-8 rounded-xl bg-slate-900 p-6 text-white sm:p-8">
          <h2 className="text-xl font-semibold">
            Platform Operator
          </h2>

          <p className="mt-4 text-sm leading-7 text-slate-300">
            Amaanitvam Foundation India
          </p>

          <div className="mt-4 space-y-2 text-sm text-slate-300">
            <p>Section 8 Company (Non-Profit)</p>
            <p>CIN: U88900DL2025NPL455183</p>
            <p>Incorporated: 12 September 2025</p>
          </div>

          <a
            href="https://www.lightforvolunteer.org"
            className="mt-5 inline-block text-sm text-blue-200 hover:text-white hover:underline"
          >
            www.lightforvolunteer.org
          </a>
        </section>

        <footer className="mt-10 border-t border-slate-200 pt-6 text-center">
          <p className="font-semibold text-slate-700">
            Light for Volunteer
          </p>

          <p className="mt-1 text-sm text-slate-500">
            An initiative of Amaanitvam Foundation India
          </p>

          <p className="mt-3 text-xs text-slate-400">
            Building Humanity Together. Every Volunteer Matters.
          </p>
        </footer>
      </div>
    </main>
  );
}
