
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Eye,
  Database,
  Mail,
  UserCheck,
  FileCheck,
  Cookie,
  Users,
  RefreshCw,
} from "lucide-react";

const sections = [
  {
    icon: FileCheck,
    title: "1. Introduction",
    content: [
      "Light for Volunteer (the “Platform”, “we”, “our” or “us”) is an initiative of Amaanitvam Foundation India, a Section 8 non-profit company incorporated in India.",
      "The Platform aims to connect volunteers, students, internship seekers, fellows and individuals with NGOs, non-profit organisations and other social-impact organisations.",
    ],
  },
  {
    icon: Database,
    title: "2. Information We Collect",
    content: [
      "Personal information: Depending on how you use the Platform, we may collect your name, email address, phone number, age or date of birth where necessary, city, state, education, skills, interests, volunteering experience, resume and profile information.",
      "Organisation information: We may collect organisation name, address, registration certificate and number, PAN, NGO Darpan ID where applicable, official contact details, authorised representative details and verification documents.",
      "Technical information: We may collect IP address, browser and device information, website usage information, and cookies or similar technologies where used.",
    ],
  },
  {
    icon: Eye,
    title: "3. How We Use Information",
    content: [
      "We may use information to create and manage accounts.",
      "To connect volunteers with opportunities and process applications.",
      "To verify organisations and their representatives.",
      "To communicate updates and respond to enquiries and complaints.",
      "To prevent fraud, impersonation and misuse.",
      "To improve the Platform and comply with applicable legal obligations.",
    ],
  },
  {
    icon: Users,
    title: "4. Sharing of Information",
    content: [
      "We may share relevant information with organisations to which you apply or express interest.",
      "Information may be shared with service providers supporting hosting, email, security or Platform operations.",
      "Information may be disclosed to competent authorities where required by law, or to parties where necessary to protect users and address safety concerns.",
      "We do not sell personal information. Organisations receiving applicant information are responsible for handling it appropriately and in accordance with applicable law.",
    ],
  },
  {
    icon: FileCheck,
    title: "5. NGO Verification Documents",
    content: [
      "Documents submitted by organisations may contain confidential or personal information.",
      "Access to these documents will be limited to authorised personnel and they will be used for verification, compliance, safety and related purposes.",
      "Confidential documents and identity records will not be publicly displayed unless there is a lawful basis and appropriate authorisation.",
    ],
  },
  {
    icon: Lock,
    title: "6. Data Security and Retention",
    content: [
      "We take reasonable technical and organisational measures to protect information against unauthorised access, disclosure, alteration, loss or misuse.",
      "No online transmission or storage can be guaranteed completely secure.",
      "Information is retained only as reasonably necessary for service delivery, verification, dispute resolution, safety and legal compliance. It may then be deleted, anonymised or securely disposed of, subject to applicable law.",
    ],
  },
  {
    icon: UserCheck,
    title: "7. Your Rights and Choices",
    content: [
      "Subject to applicable law, you may request access to, correction of or deletion of your personal information.",
      "You may withdraw consent where processing is based on consent.",
      "You may also raise privacy-related concerns by contacting us using the details provided below.",
    ],
  },
  {
    icon: Users,
    title: "8. Children and Minors",
    content: [
      "Where users below 18 may use the Platform, appropriate safeguards and verifiable parental or guardian consent will be applied where required by applicable law.",
      "Activities involving children must follow the Platform’s Child Safeguarding requirements and applicable child-protection law.",
    ],
  },
  {
    icon: Cookie,
    title: "9. Cookies and Third-Party Websites",
    content: [
      "The Platform may use cookies or similar technologies for sessions, functionality, analytics or security.",
      "You may manage cookies through your browser settings, although disabling them may affect Platform functionality.",
      "External links are governed by the privacy practices of their respective operators.",
    ],
  },
  {
    icon: RefreshCw,
    title: "10. Changes and Contact",
    content: [
      "We may update this Policy and publish the revised version with an updated date.",
      "Privacy questions, requests or complaints may be sent to either of the official email addresses provided below.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f4f9ff] text-[#244765]">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-white to-[#eff6ff] py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mx-auto mb-6 w-16 h-16 rounded-2xl bg-[#0369a1] text-white flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#0369a1] mb-3">
            Light For Volunteer
          </p>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#0f2a43]">
            Privacy Policy
          </h1>

          <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[#52718e]">
            This Policy explains how Light for Volunteer may collect, use,
            share and protect information when you use our Platform.
          </p>

          <p className="mt-4 text-sm text-[#66829b]">
            Effective Date: 26 November 2026 | Last Updated: 26 November 2026
          </p>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-[#dbeafe] rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <h2 className="text-xl font-bold text-[#0f2a43] mb-3">
            About This Policy
          </h2>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            Light for Volunteer is an initiative of Amaanitvam Foundation
            India, a Section 8 non-profit company incorporated in India.
            The Platform connects volunteers, students, internship seekers,
            fellows and individuals with NGOs, non-profit organisations and
            other social-impact organisations.
          </p>

          <div className="mt-5 border-t border-[#dbeafe] pt-5 space-y-2 text-sm text-[#52718e]">
            <p>
              <strong className="text-[#0f2a43]">Platform Operator:</strong>{" "}
              Amaanitvam Foundation India
            </p>
            <p>
              <strong className="text-[#0f2a43]">Company Type:</strong>{" "}
              Section 8 Non-Profit Company
            </p>
            <p>
              <strong className="text-[#0f2a43]">CIN:</strong>{" "}
              U88900DL2025NPL455183
            </p>
            <p>
              <strong className="text-[#0f2a43]">Incorporated:</strong>{" "}
              12 September 2025
            </p>
            <p>
              <strong className="text-[#0f2a43]">Website:</strong>{" "}
              www.lightforvolunteer.org
            </p>
          </div>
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

        <section className="mt-8 bg-[#e0f2fe] border border-[#bae6fd] rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-3">
            <Mail className="w-5 h-5 text-[#0369a1]" />
            <h2 className="text-lg font-bold text-[#0f2a43]">
              Contact Us
            </h2>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#52718e]">
            For privacy questions, requests or complaints, contact
            Amaanitvam Foundation India or the Light for Volunteer
            administration team:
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
