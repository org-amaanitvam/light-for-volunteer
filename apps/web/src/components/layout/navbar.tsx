
"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  User,
  LogOut,
  ChevronDown,
  Building2,
  Users,
  Languages,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useAuth } from "@/context/auth-context";
import { useLanguage } from "@/context/language-context";
import Image from "next/image";

function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-xl border border-[#bae6fd] bg-[#f4f9ff] p-1"
      aria-label={t("language")}
    >
      <Languages className="h-4 w-4 ml-1 text-[#0369a1]" />

      {([["en", "EN"], ["hi", "हिंदी"], ["or", "ଓଡ଼ିଆ"]] as const).map(([code, label]) => (
        <button key={code} type="button" lang={code} onClick={() => setLanguage(code)} aria-pressed={language === code}
          className={`rounded-lg px-2 py-1 text-xs font-bold transition-colors ${language === code ? "bg-[#0369a1] text-white" : "text-[#335577] hover:bg-[#e0f2fe]"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authDropdownOpen, setAuthDropdownOpen] = useState(false);
  const [joinDisclosureOpen, setJoinDisclosureOpen] = useState(false);
  const [loginDisclosureOpen, setLoginDisclosureOpen] = useState(false);
  const [mobileLoginOpen, setMobileLoginOpen] = useState(false);

  const joinDisclosureRef = useRef<HTMLDivElement>(null);
  const loginDisclosureRef = useRef<HTMLDivElement>(null);
  const authDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        joinDisclosureRef.current &&
        !joinDisclosureRef.current.contains(e.target as Node)
      ) {
        setJoinDisclosureOpen(false);
      }

      if (
        loginDisclosureRef.current &&
        !loginDisclosureRef.current.contains(e.target as Node)
      ) {
        setLoginDisclosureOpen(false);
      }

      if (
        authDropdownRef.current &&
        !authDropdownRef.current.contains(e.target as Node)
      ) {
        setAuthDropdownOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setJoinDisclosureOpen(false);
        setLoginDisclosureOpen(false);
        setAuthDropdownOpen(false);
        setMobileLoginOpen(false);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const dashboardHref =
    user?.role === "organisation"
      ? "/organisation/dashboard"
      : user?.role === "admin"
        ? "/organisation/admin"
        : user?.role === "mentor"
          ? "/mentorship/profile"
          : "/volunteer/dashboard";

  const navLinks = [
    { name: t("home"), href: "/" },
    { name: t("opportunities"), href: "/opportunities" },
    { name: t("mentors"), href: "/mentorship" },
    { name: t("about"), href: "/about" },
    { name: t("blog"), href: "/blog" },
    { name: t("contact"), href: "/contact" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/92 backdrop-blur-md border-b border-[#bae6fd]/80 shadow-[0_1px_3px_rgba(15,42,67,0.05)] transition-[border-color,background-color] duration-150">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 sm:gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] rounded-lg"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 relative shrink-0 rounded-lg overflow-hidden border border-[#bae6fd]/80 shadow-xs">
            <Image
              src="/logo.jpeg"
              alt="Light For Volunteer logo"
              fill
              className="object-contain"
              priority
            />
          </div>

          <div className="flex flex-col">
            <span className="font-extrabold text-base sm:text-lg tracking-tight text-[#0f2a43] group-hover:text-[#0369a1] transition-colors">
              Light For Volunteer
            </span>
            <span className="text-[11px] sm:text-xs font-semibold text-[#0369a1]">
              Amaanitvam Foundation
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden lg:flex items-center gap-6 xl:gap-8"
          aria-label="Main Navigation"
        >
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={`text-sm font-semibold py-1 transition-colors hover:text-[#0369a1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] rounded-md ${
                  isActive
                    ? "text-[#0369a1] border-b-2 border-[#0369a1]"
                    : "text-[#335577]"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-3">
          <LanguageToggle />
          <NotificationBell />

          {user ? (
            <div className="relative" ref={authDropdownRef}>
              <button
                type="button"
                onClick={() => setAuthDropdownOpen(!authDropdownOpen)}
                aria-expanded={authDropdownOpen}
                aria-controls="auth-user-dropdown"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#bae6fd] bg-[#f4f9ff] hover:bg-[#e0f2fe] text-[#0f2a43] transition-colors text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0369a1] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                  {user.name.charAt(0).toUpperCase()}
                </div>

                <span className="max-w-[120px] truncate">{user.name}</span>

                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#0369a1] transition-transform duration-150 ${
                    authDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {authDropdownOpen && (
                <div
                  id="auth-user-dropdown"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#bae6fd] bg-white p-2 shadow-xl z-50 animate-in fade-in duration-150 text-[#0f2a43]"
                >
                  <div className="px-3 py-2 border-b border-[#e2eaf2] mb-1">
                    <p className="text-xs font-bold text-[#0f2a43]">
                      {user.name}
                    </p>
                    <p className="text-xs text-[#5a7b9d] truncate">
                      {user.email}
                    </p>
                    <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#e0f2fe] text-[#075985] capitalize">
                      {user.role}
                    </span>
                  </div>

                  <Link
                    href={dashboardHref}
                    onClick={() => setAuthDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#0f2a43] hover:bg-[#f4f9ff] hover:text-[#0369a1] rounded-xl transition-colors"
                  >
                    <User className="w-3.5 h-3.5 text-[#0369a1]" />
                    {t("myDashboard")}
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthDropdownOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#b91c1c] hover:bg-[#fef2f2] rounded-xl transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {t("signOut")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="relative" ref={loginDisclosureRef}>
                <button
                  type="button"
                  onClick={() => {
                    setLoginDisclosureOpen((prev) => !prev);
                    setJoinDisclosureOpen(false);
                  }}
                  aria-expanded={loginDisclosureOpen}
                  aria-controls="login-disclosure-panel"
                  className="inline-flex items-center justify-center gap-1.5 font-semibold text-[#335577] hover:text-[#0369a1] text-sm h-10 px-3.5 rounded-xl hover:bg-[#f4f9ff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] cursor-pointer"
                >
                  {t("login")}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      loginDisclosureOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {loginDisclosureOpen && (
                  <div
                    id="login-disclosure-panel"
                    className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl border border-[#bae6fd] p-2 shadow-xl z-50 animate-in fade-in duration-150 text-[#0f2a43]"
                  >
                    <ul className="space-y-1">
                      <li>
                        <Link
                          href="/login"
                          onClick={() => setLoginDisclosureOpen(false)}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#f4f9ff] transition-colors text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1]"
                        >
                          <div className="p-1 rounded-lg bg-[#e0f2fe] text-[#0369a1] mt-0.5 shrink-0 group-hover:bg-[#0369a1] group-hover:text-white transition-colors">
                            <User className="w-3.5 h-3.5" aria-hidden="true" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#0f2a43] group-hover:text-[#0369a1]">
                              Login
                            </div>
                            <div className="text-[11px] text-[#5a7b9d]">
                              Volunteers, organisations &amp; mentors
                            </div>
                          </div>
                        </Link>
                      </li>

                      <li>
                        <Link
                          href="/admin/login"
                          onClick={() => setLoginDisclosureOpen(false)}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#f4f9ff] transition-colors text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1]"
                        >
                          <div className="p-1 rounded-lg bg-[#0c4a6e] text-[#e0f2fe] mt-0.5 shrink-0 group-hover:bg-[#075985] transition-colors">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#0f2a43] group-hover:text-[#0369a1]">
                              Admin Login
                            </div>
                            <div className="text-[11px] text-[#5a7b9d]">
                              Platform administrator sign in
                            </div>
                          </div>
                        </Link>
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <div className="relative" ref={joinDisclosureRef}>
                <button
                  type="button"
                  onClick={() => {
                    setJoinDisclosureOpen((prev) => !prev);
                    setLoginDisclosureOpen(false);
                  }}
                  aria-expanded={joinDisclosureOpen}
                  aria-controls="join-disclosure-panel"
                  className="inline-flex items-center justify-center rounded-xl text-sm font-bold h-10 px-4 bg-[#0369a1] hover:bg-[#075985] text-white shadow-xs gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] cursor-pointer transition-colors"
                >
                  {t("joinLight")}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      joinDisclosureOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {joinDisclosureOpen && (
                  <div
                    id="join-disclosure-panel"
                    className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl border border-[#bae6fd] p-2 shadow-xl z-50 animate-in fade-in duration-150 text-[#0f2a43]"
                  >
                    <ul className="space-y-1">
                      <li>
                        <Link
                          href="/signup/volunteer"
                          onClick={() => setJoinDisclosureOpen(false)}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#f4f9ff] transition-colors text-left group"
                        >
                          <div className="p-1 rounded-lg bg-[#e0f2fe] text-[#0369a1] mt-0.5 shrink-0 group-hover:bg-[#0369a1] group-hover:text-white transition-colors">
                            <Users className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#0f2a43] group-hover:text-[#0369a1]">
                              {t("joinVolunteer")}
                            </div>
                            <div className="text-[11px] text-[#5a7b9d]">
                              {t("findCauses")}
                            </div>
                          </div>
                        </Link>
                      </li>

                      <li>
                        <Link
                          href="/signup/organisation"
                          onClick={() => setJoinDisclosureOpen(false)}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#f4f9ff] transition-colors text-left group"
                        >
                          <div className="p-1 rounded-lg bg-[#e0f2fe] text-[#0369a1] mt-0.5 shrink-0 group-hover:bg-[#0369a1] group-hover:text-white transition-colors">
                            <Building2 className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#0f2a43] group-hover:text-[#0369a1]">
                              {t("registerOrganisation")}
                            </div>
                            <div className="text-[11px] text-[#5a7b9d]">
                              {t("coordinate")}
                            </div>
                          </div>
                        </Link>
                      </li>

                      <li>
                        <Link
                          href="/signup/mentor"
                          onClick={() => setJoinDisclosureOpen(false)}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#f4f9ff] transition-colors text-left group"
                        >
                          <div className="p-1 rounded-lg bg-[#e0f2fe] text-[#0369a1] mt-0.5 shrink-0 group-hover:bg-[#0369a1] group-hover:text-white transition-colors">
                            <Users className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#0f2a43] group-hover:text-[#0369a1]">
                              {t("joinMentor")}
                            </div>
                            <div className="text-[11px] text-[#5a7b9d]">
                              {t("guideVolunteers")}
                            </div>
                          </div>
                        </Link>
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex lg:hidden items-center gap-2">
          <LanguageToggle />
          <NotificationBell />

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2.5 rounded-xl text-[#0f2a43] hover:bg-[#e0f2fe] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-[#0369a1]" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="lg:hidden border-t border-[#bae6fd]/80 bg-white px-5 pt-3 pb-6 space-y-4 animate-in slide-in-from-top duration-200 text-[#0f2a43] shadow-lg"
        >
          <nav
            className="flex flex-col space-y-1"
            aria-label="Mobile Navigation"
          >
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`text-sm font-semibold py-2.5 px-3 rounded-xl transition-colors ${
                    isActive
                      ? "bg-[#e0f2fe] text-[#0369a1]"
                      : "text-[#0f2a43] hover:bg-[#f4f9ff] hover:text-[#0369a1]"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#e2eaf2] flex flex-col gap-2.5">
            {user ? (
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#5a7b9d]">
                  {t("signedInAs")}{" "}
                  <span className="font-semibold text-[#0f2a43]">
                    {user.email}
                  </span>
                </div>

                <Link
                  href={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#bae6fd] bg-[#f4f9ff] px-3 py-2.5 text-sm font-semibold text-[#0369a1] hover:bg-[#e0f2fe]"
                >
                  <User className="h-4 w-4 text-[#0369a1]" />
                  {t("myDashboard")}
                </Link>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-[#b91c1c] border-[#fecaca] hover:bg-[#fef2f2] bg-transparent"
                >
                  {t("signOut")}
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setMobileLoginOpen((prev) => !prev)}
                    aria-expanded={mobileLoginOpen}
                    aria-controls="mobile-login-options"
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[#bae6fd] bg-white hover:bg-[#f4f9ff] text-[#0f2a43] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1] cursor-pointer"
                  >
                    {t("login")}
                    <ChevronDown
                      className={`w-4 h-4 text-[#0369a1] transition-transform duration-150 ${
                        mobileLoginOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {mobileLoginOpen && (
                    <ul
                      id="mobile-login-options"
                      className="rounded-xl border border-[#bae6fd] bg-[#f4f9ff] p-1.5 space-y-1"
                    >
                      <li>
                        <Link
                          href="/login"
                          onClick={() => {
                            setMobileLoginOpen(false);
                            setMobileMenuOpen(false);
                          }}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0f2a43] hover:bg-white hover:text-[#0369a1] transition-colors"
                        >
                          <User className="w-4 h-4 text-[#0369a1]" aria-hidden="true" />
                          Login
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/admin/login"
                          onClick={() => {
                            setMobileLoginOpen(false);
                            setMobileMenuOpen(false);
                          }}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0f2a43] hover:bg-white hover:text-[#0369a1] transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4 text-[#0c4a6e]" aria-hidden="true" />
                          Admin Login
                        </Link>
                      </li>
                    </ul>
                  )}
                </div>

                <Link
                  href="/signup/volunteer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 px-4 rounded-xl bg-[#0369a1] hover:bg-[#075985] text-white text-sm font-bold shadow-xs transition-colors"
                >
                  {t("joinVolunteer")}
                </Link>

                <Link
                  href="/signup/organisation"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 px-4 rounded-xl bg-[#e0f2fe] hover:bg-[#bae6fd] text-[#075985] text-sm font-semibold transition-colors border border-[#bae6fd]"
                >
                  {t("registerOrganisation")}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
