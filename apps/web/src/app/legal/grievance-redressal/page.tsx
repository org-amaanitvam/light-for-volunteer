
import {
  ShieldCheck,
  MessageSquareText,
  ClipboardList,
  Search,
  Clock,
  Mail,
  Phone,
  Scale,
  AlertCircle,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Submit a Grievance",
    description:
      "Users may submit complaints or concerns relating to the Platform, volunteering activities, organisation listings, verification, or user conduct through the official contact channels.",
    icon: MessageSquareText,
  },
  {
    number: "02",
    title: "Provide Relevant Details",
    description:
      "Include a clear description of the concern and any relevant supporting information. Share only the personal information necessary to help us understand the complaint.",
    icon: ClipboardList,
  },
  {
    number: "03",
    title: "Review and Assessment",
    description:
      "The grievance will be reviewed appropriately. Additional information may be requested where necessary to understand and assess the concern.",
    icon: Search,
  },
  {
    number: "04",
    title: "Response and Resolution",
    description:
      "Appropriate action may be taken based on the nature and findings of the grievance. The Platform may communicate the outcome through the contact details provided.",
    icon: Clock,
  },
];

const grievanceTypes = [
  "Volunteer safety concerns or misconduct",
  "Harassment, discrimination, or inappropriate behaviour",
  "Concerns about an organisation or volunteer opportunity",
  "Incorrect or misleading organisation information",
  "NGO verification-related concerns",
  "Privacy or misuse of personal information",
  "Fraud, impersonation, or suspicious activity",
  "Other concerns relating to the Platform",
];

export default function GrievanceRedressalPage() {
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
            Grievance Redressal Policy
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
            A transparent channel for raising concerns and seeking
            appropriate resolution.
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
            <MessageSquareText
              className="mt-1 shrink-0 text-blue-700"
              size={24}
            />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Our Commitment
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">
                Light for Volunteer, an initiative of Amaanitvam Foundation
                India, aims to provide an accessible channel for users to
                raise concerns relating to the Platform and its activities.
                Grievances will be considered appropriately and handled with
                due regard for privacy and fairness.
              </p>
            </div>
          </div>
        </section>

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-900">
            1. Scope of the Policy
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            This policy applies to grievances raised by volunteers,
            applicants, organisation representatives and other users in
            connection with Light for Volunteer.
          </p>

          <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-7 text-slate-600 sm:text-base">
            {grievanceTypes.map((type) => (
              <li key={type}>{type}</li>
            ))}
          </ul>
        </section>

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-900">
            2. How to Raise a Grievance
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            Users can raise a grievance by contacting the Platform through
            the official email addresses below. Please provide sufficient
            details to help us understand the concern.
          </p>

          <div className="mt-5 space-y-4">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="flex gap-4 rounded-lg bg-slate-50 p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                    <Icon size={21} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold tracking-wider text-blue-600">
                      STEP {step.number}
                    </p>
                    <h3 className="font-semibold text-slate-900">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-900">
            3. Information to Include
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            To help us review a grievance, users should include the
            following information where applicable:
          </p>

          <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-7 text-slate-600 sm:text-base">
            <li>Name and contact details.</li>
            <li>A clear description of the grievance.</li>
            <li>Relevant organisation, opportunity, or account details.</li>
            <li>Date or approximate period of the incident.</li>
            <li>Supporting documents or evidence, if available.</li>
          </ul>

          <p className="mt-4 text-sm leading-7 text-slate-600">
            Please do not send passwords, payment credentials, or
            unnecessary sensitive personal information.
          </p>
        </section>

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-900">
            4. Review and Appropriate Action
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            Grievances will be assessed based on the information available
            and the nature of the concern. The Platform may seek
            clarification or supporting information where necessary.
          </p>

          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            Depending on the circumstances, appropriate measures may
            include issuing warnings, removing users from activities,
            suspending or terminating accounts, removing listings or
            verification, or referring matters to relevant authorities.
          </p>
        </section>

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-900">
            5. Privacy and Confidentiality
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            Information shared while raising a grievance will be handled
            with appropriate care and used for reviewing and addressing the
            concern, subject to applicable legal requirements and the
            Platform&apos;s Privacy Policy.
          </p>
        </section>

        <section className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-1 shrink-0 text-amber-700"
              size={23}
            />
            <div>
              <h2 className="font-semibold text-amber-900">
                Immediate Safety Concerns
              </h2>
              <p className="mt-2 text-sm leading-7 text-amber-900">
                If someone is in immediate danger in India, contact
                emergency services at{" "}
                <a
                  href="tel:112"
                  className="font-bold underline underline-offset-2"
                >
                  112
                </a>
                . Do not wait for a response from the Platform before
                seeking emergency assistance.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-slate-900 p-6 text-white sm:p-8">
          <h2 className="text-xl font-semibold">
            6. Grievance Contact Details
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            For grievance-related communication, contact Light for
            Volunteer through the official channels:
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

          <div className="mt-6 border-t border-slate-700 pt-5">
            <p className="text-sm text-slate-300">
              Grievance Officer details will be published after formal
              appointment and confirmation by the organisation.
            </p>
          </div>
        </section>

        <footer className="mt-10 border-t border-slate-200 pt-6 text-center">
          <div className="flex items-center justify-center gap-2 text-slate-700">
            <Scale size={18} />
            <p className="font-semibold">Light for Volunteer</p>
          </div>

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
