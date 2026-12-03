
import Link from "next/link";
import {
  ShieldCheck,
  FileCheck,
  Building2,
  ClipboardCheck,
  SearchCheck,
  BadgeCheck,
  Mail,
  AlertCircle,
  RefreshCw,
  Wallet,
  Lock,
  ArrowRight,
} from "lucide-react";

const steps = [
  {
    icon: Building2,
    number: "01",
    title: "Application Submission",
    description:
      "Organisations submit their application with their legal identity, registration details, authorised representative information and supporting documents.",
  },
  {
    icon: FileCheck,
    number: "02",
    title: "Document Review",
    description:
      "The Platform reviews the submitted information and documents. Additional information or clarification may be requested where necessary.",
  },
  {
    icon: SearchCheck,
    number: "03",
    title: "Verification Checks",
    description:
      "Where available, the Platform may check relevant official records and issuing authorities. Additional checks may be conducted when required.",
  },
  {
    icon: ClipboardCheck,
    number: "04",
    title: "Decision and Communication",
    description:
      "The organisation is informed of the verification decision. If approved, the applicable verification status is communicated or displayed on the Platform.",
  },
  {
    icon: RefreshCw,
    number: "05",
    title: "Ongoing Review",
    description:
      "Organisations should notify the Platform of significant changes. Verification may be reviewed periodically or whenever concerns arise.",
  },
];

const eligibleOrganisations = [
  "Registered public charitable trusts",
  "Registered societies",
  "Section 8 companies",
  "Other legally recognised non-profit organisations",
  "Eligible social-impact organisations, subject to applicable requirements",
];

const documents = [
  "Registration or incorporation certificate",
  "Registered organisation name, number and office details",
  "PAN details",
  "NGO Darpan ID, where applicable",
  "12A or 80G documents, where claimed",
  "FCRA registration or prior permission, where applicable",
  "Official website or social media information",
  "Proof of authorised representative",
  "Recent activity or project evidence",
  "Other documents reasonably necessary for verification",
];

const verificationLevels = [
  {
    title: "Basic Identity Verified",
    description:
      "A verification level identifying the scope of basic identity checks carried out by the Platform.",
  },
  {
    title: "Documents Verified",
    description:
      "A verification level identifying the scope of document checks carried out by the Platform.",
  },
  {
    title: "Enhanced Verification",
    description:
      "A verification level identifying the scope of additional checks carried out by the Platform.",
  },
];

export default function HowWeVerifyPage() {
  return (
    <div className="min-h-screen bg-[#f4f9ff] text-[#244765]">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-white to-[#eff6ff] py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mx-auto mb-6 w-16 h-16 rounded-2xl bg-[#0369a1] text-white flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#0369a1] mb-3">
            Trust Through Transparency
          </p>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#0f2a43]">
            NGO Verification Guidelines
          </h1>

          <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[#52718e]">
            Understand how we review organisation information and documents
            to support a more transparent and trustworthy volunteering
            community.
          </p>

          <p className="mt-4 text-sm text-[#66829b]">
            Effective Date: 26 November 2026 | Last Updated: 26 November 2026
          </p>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <section className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <h2 className="text-2xl font-bold text-[#0f2a43] mb-4">
            1. Purpose of Verification
          </h2>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            Light for Volunteer is an initiative of Amaanitvam Foundation
            India. Our verification process aims to create a more trusted
            environment, promote transparency and help reduce impersonation,
            misleading opportunities and fraudulent activity.
          </p>
        </section>

        <section className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-5">
            <Building2 className="w-6 h-6 text-[#0369a1]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0f2a43]">
              2. Eligible Organisations
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e] mb-5">
            Organisations that may be eligible for verification include:
          </p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {eligibleOrganisations.map((organisation) => (
              <li
                key={organisation}
                className="flex items-start gap-3 bg-[#f4f9ff] rounded-xl p-4 text-sm text-[#335577]"
              >
                <ShieldCheck className="w-5 h-5 text-[#0284c7] shrink-0" />
                <span>{organisation}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-12">
          <div className="text-center mb-8">
            <p className="text-sm font-bold uppercase tracking-wider text-[#0369a1]">
              Our Process
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f2a43] mt-2">
              3. Steps in Organisation Verification
            </h2>
          </div>

          <div className="space-y-5">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col sm:flex-row gap-5"
                >
                  <div className="flex items-center gap-3 sm:block">
                    <div className="w-12 h-12 rounded-xl bg-[#e0f2fe] text-[#0369a1] flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6" />
                    </div>

                    <span className="text-sm font-bold text-[#0284c7] sm:hidden">
                      STEP {step.number}
                    </span>
                  </div>

                  <div className="flex-1">
                    <span className="hidden sm:block text-xs font-bold tracking-widest text-[#0284c7] mb-2">
                      STEP {step.number}
                    </span>

                    <h3 className="text-lg font-bold text-[#0f2a43] mb-2">
                      {step.title}
                    </h3>

                    <p className="text-sm sm:text-base leading-7 text-[#52718e]">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-5">
            <FileCheck className="w-6 h-6 text-[#0369a1]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0f2a43]">
              4. Documents Required
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e] mb-5">
            Depending on the organisation&apos;s legal structure and
            verification requirements, documents may include:
          </p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {documents.map((document) => (
              <li
                key={document}
                className="flex items-start gap-3 bg-[#f4f9ff] rounded-xl p-4 text-sm text-[#335577]"
              >
                <ShieldCheck className="w-5 h-5 text-[#0284c7] shrink-0" />
                <span>{document}</span>
              </li>
            ))}
          </ul>

          <p className="text-sm leading-6 text-[#66829b] mt-5">
            Organisations must ensure that submitted documents are genuine,
            valid and accurate.
          </p>
        </section>

        <section className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-5">
            <BadgeCheck className="w-6 h-6 text-[#0369a1]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0f2a43]">
              5. Verification Levels
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e] mb-5">
            The Platform may provide the following verification levels:
          </p>

          <div className="space-y-4">
            {verificationLevels.map((level) => (
              <div
                key={level.title}
                className="flex gap-4 items-start bg-[#f4f9ff] rounded-xl p-4"
              >
                <BadgeCheck className="w-6 h-6 text-[#0284c7] shrink-0" />
                <div>
                  <h3 className="font-bold text-[#0f2a43]">
                    {level.title}
                  </h3>
                  <p className="text-sm leading-6 text-[#52718e] mt-1">
                    {level.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-sm leading-6 text-[#66829b] mt-5">
            The scope of checks covered by each verification level should be
            clearly displayed on the Platform.
          </p>
        </section>

        <section className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Wallet className="w-6 h-6 text-[#0369a1]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0f2a43]">
              6. Verification Fees
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            Any verification fee must be disclosed clearly before an
            organisation submits an application or makes a payment. A fee
            must not be described as a government fee unless it is genuinely
            payable to the relevant government authority.
          </p>

          <p className="text-sm sm:text-base leading-7 text-[#52718e] mt-3">
            If verification is free, the Platform should clearly state that
            no verification fee is charged.
          </p>
        </section>

        <section className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-5">
            <AlertCircle className="w-6 h-6 text-[#0369a1]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0f2a43]">
              7. Rejection, Suspension and Renewal
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e] mb-4">
            An application or verification status may be rejected,
            suspended or reviewed in circumstances including:
          </p>

          <ul className="space-y-3">
            {[
              "Incomplete or inconsistent information or documents.",
              "Suspected alteration, fraud or misrepresentation.",
              "Inability to verify submitted information.",
              "Prohibited or unsafe activities.",
              "Violations of Platform policies.",
            ].map((reason) => (
              <li
                key={reason}
                className="flex gap-3 text-sm sm:text-base leading-7 text-[#52718e]"
              >
                <span className="text-[#0284c7] mt-1">•</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>

          <p className="text-sm sm:text-base leading-7 text-[#52718e] mt-5">
            Organisations should notify the Platform of significant changes
            to their details or registration status. Verification may be
            subject to periodic review or additional checks when concerns
            arise.
          </p>
        </section>

        <section className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Lock className="w-6 h-6 text-[#0369a1]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#0f2a43]">
              8. Document Privacy and Confidentiality
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            Documents submitted for verification are handled in accordance
            with the Platform&apos;s Privacy Policy and applicable law.
            Confidential documents will not be publicly displayed without
            a lawful basis and appropriate authorisation.
          </p>
        </section>

        <section className="bg-[#e0f2fe] border border-[#bae6fd] rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#0f2a43] mb-3">
            9. Important Verification Disclaimer
          </h2>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            Verification is based on a limited review of information and
            documents. It is not government endorsement, a financial
            soundness assessment, a full independent audit, legal
            certification or a guarantee of an organisation&apos;s future
            conduct or safety. Volunteers should exercise their own
            judgement before participating in any opportunity.
          </p>
        </section>

        <section className="mt-8 text-center">
          <Mail className="w-7 h-7 text-[#0369a1] mx-auto mb-3" />

          <h2 className="text-xl font-bold text-[#0f2a43]">
            10. Reporting Concerns
          </h2>

          <p className="text-sm text-[#52718e] mt-2">
            If you have concerns about an organisation, its documents or
            a verification status, contact our team:
          </p>

          <div className="mt-3 space-y-2">
            <p>
              <a
                href="mailto:contactus@amaanitvam.org"
                className="font-semibold text-[#0369a1] hover:underline"
              >
                contactus@amaanitvam.org
              </a>
            </p>
            <p>
              <a
                href="mailto:admin@lightforvolunteer.org"
                className="font-semibold text-[#0369a1] hover:underline"
              >
                admin@lightforvolunteer.org
              </a>
            </p>
            <p className="text-sm text-[#52718e]">
              Phone: +91 9899923266
            </p>
          </div>

          <p className="text-sm leading-6 text-[#52718e] mt-5">
            The Platform may investigate reports, request additional
            information, suspend listings or remove verification where
            appropriate.
          </p>
        </section>

        <div className="mt-10 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0369a1] px-6 py-3 text-sm font-semibold text-white hover:bg-[#075985] transition-colors"
          >
            Back to Home
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
