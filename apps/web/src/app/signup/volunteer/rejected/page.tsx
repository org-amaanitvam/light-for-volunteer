"use client";

import Link from "next/link";
import {
  XCircle,
  MessageCircle,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";

export default function RejectedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center shadow-lg sm:p-10">

        {/* Rejection Icon */}
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#FEE2E2]">
          <XCircle className="h-12 w-12 text-[#DC2626]" />
        </div>

        {/* Heading */}
        <h1 className="mb-3 text-2xl font-bold text-[#0F2A43] sm:text-3xl">
          Application Not Approved
        </h1>

        <p className="mb-8 text-sm leading-6 text-[#64748B]">
          Unfortunately, your volunteer application has not been approved
          at this time. We appreciate your interest in our community.
        </p>

        {/* Rejected Status */}
        <div className="mb-6 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5">
          <div className="mb-3 flex items-center justify-center gap-2">
            <XCircle className="h-5 w-5 text-[#DC2626]" />
            <span className="font-semibold text-[#991B1B]">
              Application Rejected
            </span>
          </div>

          <p className="text-sm leading-6 text-[#991B1B]">
            Your application was reviewed by the organisation.
            Please contact the organisation for further information.
          </p>
        </div>

        {/* What Can You Do? */}
        <div className="mb-8 rounded-2xl bg-[#F8FAFC] p-5 text-left">
          <h2 className="mb-4 font-semibold text-[#0F2A43]">
            What can you do next?
          </h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#0369A1]" />
              <p className="text-sm text-[#475569]">
                Contact your organisation to understand the decision.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
              <p className="text-sm text-[#475569]">
                Follow the organisation&apos;s guidance about future applications.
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
          Thank you for considering our volunteering community.
        </p>
      </div>
    </div>
  );
}