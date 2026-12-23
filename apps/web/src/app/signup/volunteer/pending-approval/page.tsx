
"use client";

import { LumiGuide } from "@/components/lumi/lumi-guide";
import Link from "next/link";
import { Clock3, CheckCircle2, Mail, ArrowLeft } from "lucide-react";

export default function PendingApprovalPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center shadow-lg sm:p-10">

        <div className="mb-6 text-left"><LumiGuide message="volunteerSubmitted" /></div>
        {/* Success Icon */}
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#DCFCE7]">
          <CheckCircle2 className="h-11 w-11 text-[#16A34A]" />
        </div>

        {/* Heading */}
        <h1 className="mb-3 text-2xl font-bold text-[#0F2A43] sm:text-3xl">
          Application Submitted!
        </h1>

        <p className="mb-8 text-sm leading-6 text-[#64748B]">
          Your volunteer registration has been submitted successfully.
          Thank you for your interest in making a difference!
        </p>

        {/* Pending Status */}
        <div className="mb-6 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-5">
          <div className="mb-3 flex items-center justify-center gap-2">
            <Clock3 className="h-5 w-5 text-[#D97706]" />
            <span className="font-semibold text-[#92400E]">
              Pending Approval
            </span>
          </div>

          <p className="text-sm leading-6 text-[#92400E]">
            Your selected organisation will review your application.
            You will be able to proceed once your application is approved.
          </p>
        </div>

        {/* Next Steps */}
        <div className="mb-8 rounded-2xl bg-[#F8FAFC] p-5 text-left">
          <h2 className="mb-4 font-semibold text-[#0F2A43]">
            What happens next?
          </h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
              <p className="text-sm text-[#475569]">
                Your registration details have been submitted.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
              <p className="text-sm text-[#475569]">
                The organisation will review your application.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#0369A1]" />
              <p className="text-sm text-[#475569]">
                Check your email for updates about your application.
              </p>
            </div>
          </div>
        </div>

        {/* Back to Home */}
        <Link
          href="/"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#56051A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6F0B24]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <p className="mt-6 text-xs text-[#94A3B8]">
          Thank you for being a part of our volunteering community.
        </p>
      </div>
    </div>
  );
}