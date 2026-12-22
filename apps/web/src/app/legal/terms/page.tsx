
import Link from "next/link";
import {
  FileText,
  Users,
  ShieldCheck,
  ClipboardCheck,
  AlertCircle,
  Scale,
  Mail,
  UserCheck,
  Wallet,
  Award,
  Copyright,
  Building2,
} from "lucide-react";

const sections = [
  {
    icon: FileText,
    title: "1. Acceptance and Purpose",
    content: [
      "These Terms govern use of Light for Volunteer, an initiative of Amaanitvam Foundation India (the “Platform”).",
      "The Platform helps connect volunteers, students, interns, fellows and individuals with NGOs, non-profit organisations and other social-impact organisations for volunteering, internships, fellowships and related activities.",
      "By using the Platform, you agree to these Terms.",
    ],
  },
  {
    icon: Users,
    title: "2. Eligibility",
    content: [
      "Users must provide accurate information and meet the eligibility requirements of each opportunity.",
      "Where a user is below 18, parental or guardian consent and additional safeguards may be required by applicable law.",
      "Organisations must be legally eligible to operate and provide accurate identity and activity information.",
    ],
  },
  {
    icon: UserCheck,
    title: "3. User Responsibilities",
    content: [
      "Users must provide truthful information and protect their account credentials.",
      "Users must use the Platform lawfully and treat others respectfully.",
      "Harassment, discrimination, fraud and impersonation are prohibited.",
      "Users must not upload unlawful, misleading or malicious content.",
      "Users must not misuse personal information obtained through the Platform.",
    ],
  },
  {
    icon: Building2,
    title: "4. Organisation Responsibilities",
    content: [
      "Organisations must provide genuine registration and contact details and submit authentic documents.",
      "Organisations must accurately describe opportunities, duties, eligibility, duration and whether the opportunity is paid or unpaid.",
      "Organisations must avoid misleading recruitment, respect volunteer safety and privacy, and obtain required permissions for activities involving children.",
      "Organisations must not demand unauthorised payments, deposits or purchases from applicants.",
    ],
  },
  {
    icon: ClipboardCheck,
    title: "5. Opportunities and Applications",
    content: [
      "Listings may be submitted by third parties.",
      "We do not guarantee that an opportunity will remain available, that an applicant will be selected, that an organisation will respond, or that an opportunity will result in employment, internship or certification.",
      "Selection decisions are made by the relevant organisation unless expressly stated otherwise.",
      "Users should independently confirm opportunity details before accepting an opportunity.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "6. Verification",
    content: [
      "A verification status means certain information or documents have been reviewed under the Platform’s process.",
      "Verification is not government endorsement, legal certification, financial audit or a guarantee of an organisation’s conduct.",
      "We may suspend or remove listings or verification if information is false, misleading, incomplete or outdated.",
    ],
  },
  {
    icon: Wallet,
    title: "7. Fees and Payments",
    content: [
      "No registration or application fees are charged to volunteers, internship applicants, fellowship applicants or organisations for accessing or applying to opportunities, unless a future paid service is clearly disclosed before the user agrees to it.",
      "Users should not pay individuals claiming to represent the Platform without confirmation through official channels.",
      "The Platform is not responsible for unauthorised payments made directly to third parties.",
    ],
  },
  {
    icon: Award,
    title: "8. Certificates and Letters",
    content: [
      "Certificates, appreciation letters, experience letters or recommendation letters are issued only by the organisation or programme responsible for the activity.",
      "The Platform does not guarantee that every opportunity provides a certificate or letter.",
    ],
  },
  {
    icon: Copyright,
    title: "9. Intellectual Property",
    content: [
      "The Platform’s name, logo, design, text and original materials are protected by applicable law.",
      "Users may not copy or commercially exploit these materials without permission, except as permitted by law.",
      "Users retain ownership of submitted content and grant the Platform limited permission to use, display and process it for operating the service, subject to the Privacy Policy and applicable law.",
    ],
  },
  {
    icon: AlertCircle,
    title: "10. Suspension and Termination",
    content: [
      "We may restrict, suspend or terminate access for violation of these Terms, false information, fraud, harassment, misuse of personal information, safety risks or unlawful conduct.",
      "Users may request account closure by contacting us.",
    ],
  },
  {
    icon: Scale,
    title: "11. Disclaimer and Liability",
    content: [
      "The Platform is a connecting and information service and is not automatically the employer, recruiting agency, legal representative or supervisor of every organisation or opportunity.",
      "To the extent permitted by law, we are not liable for indirect or consequential losses arising from third-party conduct, inaccurate listings or interactions between users and organisations.",
      "Nothing in these Terms excludes liability that cannot legally be excluded.",
    ],
  },
  {
    icon: Scale,
    title: "12. Governing Law and Contact",
    content: [
      "These Terms are governed by the laws of India.",
      "Subject to applicable law, courts having jurisdiction over the Platform operator’s registered office shall have jurisdiction.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f4f9ff] text-[#244765]">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-white to-[#eff6ff] py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mx-auto mb-6 w-16 h-16 rounded-2xl bg-[#0369a1] text-white flex items-center justify-center shadow-lg">
            <FileText className="w-8 h-8" />
          </div>

          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#0369a1] mb-3">
            Light For Volunteer
          </p>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#0f2a43]">
            Terms &amp; Conditions
          </h1>

          <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[#52718e]">
            Please read these Terms carefully before using the Light for
            Volunteer Platform.
          </p>

          <p className="mt-4 text-sm text-[#66829b]">
            Effective Date: 26 November 2026 | Last Updated: 26 November 2026
          </p>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <h2 className="text-xl font-bold text-[#0f2a43] mb-3">
            Welcome to Light for Volunteer
          </h2>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            Light for Volunteer is an initiative of Amaanitvam Foundation
            India. The Platform connects volunteers, students, interns,
            fellows and individuals with NGOs, non-profit organisations and
            other social-impact organisations for volunteering, internships,
            fellowships and related activities.
          </p>
        </div>

        <div className="space-y-6">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <section
                key={section.title}
                className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-[#e0f2fe] text-[#0369a1] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>

                  <h2 className="text-lg sm:text-xl font-bold text-[#0f2a43]">
                    {section.title}
                  </h2>
                </div>

                <ul className="space-y-3">
                  {section.content.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 text-sm sm:text-base leading-7 text-[#52718e]"
                    >
                      <span className="text-[#0284c7] mt-1">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <section className="mt-8 bg-[#fff7e0] border border-[#f5df9e] rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-3">
            <AlertCircle className="w-5 h-5 text-[#946b12]" />
            <h2 className="text-lg font-bold text-[#0f2a43]">
              Registered Office and Jurisdiction
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            The registered office address and jurisdiction must be confirmed
            against current MCA records before publication.
          </p>
        </section>

        <section className="mt-8 bg-[#e0f2fe] border border-[#bae6fd] rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-3">
            <Mail className="w-5 h-5 text-[#0369a1]" />
            <h2 className="text-lg font-bold text-[#0f2a43]">
              Contact Us
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            For questions about these Terms or the Platform, contact:
          </p>

          <div className="mt-4 space-y-2">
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
              Phone:{" "}
              <a
                href="tel:+919899923266"
                className="font-semibold text-[#0369a1] hover:underline"
              >
                +91 9899923266
              </a>
            </p>
          </div>
        </section>

        <div className="mt-10 text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-[#0369a1] px-6 py-3 text-sm font-semibold text-white hover:bg-[#075985] transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </main>
    </div>
  );
}
