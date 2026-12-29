"use client";

import { LumiGuide } from "@/components/lumi/lumi-guide";
import React, { useState,useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
  ArrowRight,
   Building2,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Award,
  Clock,
  Sparkles,
  
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

import CompanyPicker, {
  type Organisation,
} from "@/components/volunteer/company-picker";




export default function VolunteerSignupPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signupCompleted, setSignupCompleted] = useState(false);
  const [step, setStep] = useState<"organisation" | "signup">("organisation");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);

const [selectedOrganisation, setSelectedOrganisation] =
  useState<Organisation | null>(null);


  const [organisations, setOrganisations] = useState<Organisation[]>([]);
const [organisationsLoading, setOrganisationsLoading] = useState(true);
const [organisationsError, setOrganisationsError] = useState<string | null>(null);


  const [termsAccepted, setTermsAccepted] = useState(false);
const [privacyAccepted, setPrivacyAccepted] = useState(false);



useEffect(() => {
  let isMounted = true;

  const fetchOrganisations = async () => {
    try {
      setOrganisationsLoading(true);
      setOrganisationsError(null);

      const response = await api.getPublicOrganisations();

      if (isMounted) {
        const mappedOrganisations: Organisation[] = response.map((org) => ({
          id: org.id,
          name: org.orgName,
          description: org.about || "No description available.",
        }));

        setOrganisations(mappedOrganisations);
      }
    } catch (err: unknown) {
      if (isMounted) {
        setOrganisationsError(
          err instanceof Error
            ? err.message
            : "Unable to load organisations. Please try again.",
        );
      }
    } finally {
      if (isMounted) {
        setOrganisationsLoading(false);
      }
    }
  };

  fetchOrganisations();

  return () => {
    isMounted = false;
  };
}, []);

  const handleSendOtp = async () => {
  setError(null);
  setOtpLoading(true);

  try {
    await api.sendOtp({
      email: email.trim(),
      purpose: "registration",
    });

    setOtpSent(true);
    setOtpVerified(false);
    setOtp("");
    setError(null);
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Unable to send OTP"
    );
  } finally {
    setOtpLoading(false);
  }
};

  const handleVerifyOtp = async () => {
  setError(null);
  setOtpLoading(true);

  try {
    await api.verifyOtp({
      email: email.trim(),
      code: otp,
      purpose: "registration",
    });

    setOtpVerified(true);
    setError(null);
  } catch (err: unknown) {
    setError(
      err instanceof Error
        ? err.message
        : "Invalid OTP. Please try again."
    );
  } finally {
    setOtpLoading(false);
  }
};

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError(null);

  if (!selectedOrganisation) {
    setError("Please select an organisation first.");
    return;
  }
  if (!otpVerified) {
  setError("Please verify your email with OTP before continuing.");
  return;
}

  setLoading(true);

  try {
    // Step 1: Create volunteer account only if not already created.
    if (!signupCompleted) {
      const res = await api.signup({
        name: name.trim(),
        email: email.trim(),
        password,
        role: "volunteer",
        phone: phone.trim() || undefined,
        city: city.trim() || undefined,
      });

      setUser(res.user);
      setSignupCompleted(true);
    }

    // Step 2: Send membership request to selected organisation.
    await api.requestMembership(selectedOrganisation.id);

    // Step 3: Open pending approval page.
    router.push("/signup/volunteer/pending-approval");
  } catch (err: unknown) {
    if (err instanceof Error) {
      setError(err.message);
    } else {
      setError(
        "Something went wrong. Please try again.",
      );
    }
  } finally {
    setLoading(false);
  }
};
  return (
  <>
    <LumiGuide message={step === "organisation" ? "volunteer" : otpVerified ? "registrationVerified" : otpSent ? "registrationOtpSent" : "volunteerDetails"} />
    {step === "organisation" ? (
  organisationsLoading ? (
    <div className="min-h-[70vh] flex items-center justify-center">
      <p className="text-sm text-[#475569]">
        Loading verified organisations...
      </p>
    </div>
  ) : organisationsError ? (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4">
      <p className="text-sm text-red-600">{organisationsError}</p>
      <Button
        onClick={() => window.location.reload()}
        variant="default"
      >
        Try Again
      </Button>
    </div>
  ) : (
    <CompanyPicker
      organisations={organisations}
      onContinue={(organisation) => {
        setSelectedOrganisation(organisation);
        setStep("signup");
      }}
    />
  )
) : (
      <div className="min-h-[85vh] bg-transparent py-10 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Volunteer Dossier Column */}
        <div className="lg:col-span-5 bg-[#0C4A6E] rounded-3xl p-7 sm:p-9 text-white flex flex-col justify-between shadow-[0_12px_32px_rgba(12,74,110,0.15)] relative overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-luminosity pointer-events-none"
            style={{ backgroundImage: "url('/Zephyr%20032.png')" }}
            aria-hidden="true"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0C4A6E]/85 via-[#0C4A6E]/75 to-[#075985]/80 pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold tracking-wide uppercase text-[#E0F2FE]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#93C5FD]" />
              Volunteer Passport Dossier
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                Build your verified civic service record
              </h1>
              <p className="text-sm text-[#E0F2FE]/90 leading-relaxed">
                Join India&apos;s volunteer network. Track genuine community hours, receive verified completion certificates, and support grassroots change.
              </p>
            </div>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <div className="w-8 h-8 rounded-xl bg-[#0369A1] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-[#E0F2FE]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Verified Impact Hours</div>
                  <div className="text-[11px] text-[#E0F2FE]/80 mt-0.5">
                    Service hours and drive contributions confirmed directly by host organisations.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <div className="w-8 h-8 rounded-xl bg-[#0369A1] flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4 text-[#E0F2FE]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Auditable PDF Certificates</div>
                  <div className="text-[11px] text-[#E0F2FE]/80 mt-0.5">
                    Download official completion certificates with unique Certificate IDs issued upon drive completion.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <div className="w-8 h-8 rounded-xl bg-[#0369A1] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#E0F2FE]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Mentorship & Guidance</div>
                  <div className="text-[11px] text-[#E0F2FE]/80 mt-0.5">
                    Access experienced community mentors in education, environment, and civic engagement.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 mt-6 border-t border-white/15 text-[11px] text-[#E0F2FE]/70 flex items-center justify-between">
            <span>Free individual account</span>
            <span>Zero advertising</span>
          </div>
        </div>

        {/* Right Form Card Column */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#BAE6FD] p-7 sm:p-9 shadow-[0_4px_24px_rgba(3,105,161,0.06)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[#E0F2FE] pb-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F2A43] tracking-tight">Create Volunteer Account</h2>
                <p className="text-xs text-[#475569] mt-0.5">Enter your details to initiate your volunteer ledger</p>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-[#F4F9FF] border border-[#BAE6FD] text-[11px] font-semibold text-[#0369A1]">
                Individual Member
              </span>
            </div>
              
                          {selectedOrganisation && (
              <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#DBEAFE]">
                    <Building2 className="h-5 w-5 text-[#0369A1]" />
                  </div>

                  <div>
                    <p className="text-xs text-[#64748B]">
                      Selected Organisation
                    </p>
                    <p className="text-sm font-semibold text-[#0F2A43]">
                      {selectedOrganisation.name}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep("organisation")}
                  className="text-xs font-semibold text-[#0369A1] hover:underline"
                >
                  Change
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626] mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="vol-name"
                  className="block text-xs font-semibold text-[#0F2A43] mb-1.5"
                >
                  Full Name <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                  <Input
                    id="vol-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="vol-email"
                  className="block text-xs font-semibold text-[#0F2A43] mb-1.5"
                >
                  Email Address <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                  <Input
                    id="vol-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setOtpSent(false);
                      setOtpVerified(false);
                      setOtp("");
                    }}
                    placeholder="aarav@example.com"
                    className="pl-10"
                  />
                </div>
                                {!otpVerified && (
                  <div className="mt-3 space-y-3">
                    <Button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={otpLoading || !email.trim()}
                    >
                      {otpLoading ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                    </Button>

                    {otpSent && (
                      <div className="space-y-2">
                        <Input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter 6-digit OTP"
                          value={otp}
                          onChange={(e) =>
                            setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                        />

                        <Button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={otpLoading || otp.length !== 6}
                        >
                          {otpLoading ? "Verifying..." : "Verify OTP"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {otpVerified && (
                  <p className="mt-2 text-sm font-medium text-green-600">
                    ✓ Email verified successfully
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="vol-password"
                    className="block text-xs font-semibold text-[#0F2A43]"
                  >
                    Create Password <span className="text-[#DC2626]">*</span>
                  </label>
                  <span className="text-[11px] text-[#64748B]">Minimum 8 characters</span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                  <Input
                    id="vol-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F2A43] p-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="vol-phone"
                    className="block text-xs font-semibold text-[#0F2A43] mb-1.5"
                  >
                    Phone <span className="text-[11px] font-normal text-[#64748B]">(Optional)</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                    <Input
                      id="vol-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vol-city"
                    className="block text-xs font-semibold text-[#0F2A43] mb-1.5"
                  >
                    City <span className="text-[11px] font-normal text-[#64748B]">(Optional)</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                    <Input
                      id="vol-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Mumbai, Bengaluru"
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>


              <div className="space-y-3 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-4">
  <label className="flex items-start gap-3 cursor-pointer">
    <input
      type="checkbox"
      checked={termsAccepted}
      onChange={(e) => setTermsAccepted(e.target.checked)}
      className="mt-1 h-4 w-4 accent-[#0369A1]"
    />
    <span className="text-xs text-[#334155]">
      I agree to the Terms & Conditions.
      <span className="text-red-500"> *</span>
    </span>
  </label>

  <label className="flex items-start gap-3 cursor-pointer">
    <input
      type="checkbox"
      checked={privacyAccepted}
      onChange={(e) => setPrivacyAccepted(e.target.checked)}
      className="mt-1 h-4 w-4 accent-[#0369A1]"
    />
    <span className="text-xs text-[#334155]">
      I agree to the Privacy Policy.
      <span className="text-red-500"> *</span>
    </span>
  </label>
</div>


              <Button
                type="submit"
                disabled={loading || !termsAccepted || !privacyAccepted}
                variant="default"
                className="w-full mt-2 h-11 text-sm font-semibold tracking-wide"
              >
               {loading
  ? signupCompleted
    ? "Sending Membership Request..."
    : "Creating Volunteer Account..."
  : signupCompleted
    ? "Retry Membership Request"
    : "Complete Volunteer Registration"}
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </form>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E0F2FE]">
            <p className="text-xs text-[#475569] text-center mb-2.5 font-medium">
              Already have an account, or registering for another role?
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs">
              <Link
                href="/login"
                className="font-semibold text-[#0369A1] hover:text-[#075985] underline underline-offset-2"
              >
                Sign In to Existing Account
              </Link>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                •
              </span>
              <Link
                href="/signup/organisation"
                className="font-semibold text-[#0369A1] hover:text-[#075985] underline underline-offset-2"
              >
                Register an Organisation
              </Link>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                •
              </span>
              <Link
                href="/signup/mentor"
                className="font-semibold text-[#0369A1] hover:text-[#075985] underline underline-offset-2"
              >
                Apply as Mentor
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
    )}
  </>
  );
}