"use client";

import { LumiGuide } from "@/components/lumi/lumi-guide";
import Link from "next/link";
import {
  CheckCircle2,
  Award,
  HeartHandshake,
  ArrowRight,
} from "lucide-react";

export default function ApprovedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center shadow-lg sm:p-10">

        <div className="mb-6 text-left"><LumiGuide message="approved" /></div>
        {/* Success Icon */}
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#DCFCE7]">
          <CheckCircle2 className="h-12 w-12 text-[#16A34A]" />
        </div>

        {/* Heading */}
        <h1 className="mb-3 text-2xl font-bold text-[#0F2A43] sm:text-3xl">
          Application Approved!
        </h1>

        <p className="mb-8 text-sm leading-6 text-[#64748B]">
          Congratulations! Your volunteer application has been approved.
          We are excited to have you as part of our community.
        </p>

        {/* Approved Status */}
        <div className="mb-6 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-5">
          <div className="mb-3 flex items-center justify-center gap-2">
            <Award className="h-5 w-5 text-[#16A34A]" />
            <span className="font-semibold text-[#166534]">
              Approved Successfully
            </span>
          </div>

          <p className="text-sm leading-6 text-[#166534]">
            Your organisation has reviewed and approved your volunteer
            application. You can now continue your volunteering journey.
          </p>
        </div>

        {/* Next Steps */}
        <div className="mb-8 rounded-2xl bg-[#F8FAFC] p-5 text-left">
         <h2 className="mb-4 font-semibold text-[#0F2A43]">
  What&apos;s Next?
</h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
              <p className="text-sm text-[#475569]">
                Your volunteer application is approved.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[#0369A1]" />
              <p className="text-sm text-[#475569]">
                Explore volunteering opportunities.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
              <p className="text-sm text-[#475569]">
                Start making a positive difference in your community.
              </p>
            </div>
          </div>
        </div>

        {/* Dashboard Button */}
        <Link
          href="/volunteer/dashboard"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#56051A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6F0B24]"
        >
          Go to Volunteer Dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>

        <p className="mt-6 text-xs text-[#94A3B8]">
          Welcome to our volunteering community!
        </p>
      </div>
    </div>
  );
}