"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/context/auth-context";
import { api, type ApplicationItem } from "@/lib/api";

const STORAGE_KEY = "lfv_attendance_code";

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function readToken() {
  const scanned = window.location.hash.slice(1);
  if (!scanned) return sessionStorage.getItem(STORAGE_KEY) ?? "";
  return /^[A-Za-z0-9_.-]{1,2048}$/.test(scanned) ? scanned : "";
}

function readServerToken() {
  return null;
}

export default function CheckInPage() {
  const { user, loading } = useAuth();
  const token = useSyncExternalStore<string | null>(subscribeToHash, readToken, readServerToken);
  const [application, setApplication] = useState<ApplicationItem>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (token === null || !window.location.hash) return;
    if (token) sessionStorage.setItem(STORAGE_KEY, token);
    else sessionStorage.removeItem(STORAGE_KEY);
    window.history.replaceState(null, "", window.location.pathname);
  }, [token]);

  async function checkIn() {
    if (!token || busy) return;
    setBusy(true);
    setError("");
    try {
      const completed = await api.request<ApplicationItem>("/applications/check-in", {
        method: "POST", body: JSON.stringify({ token }),
      });
      sessionStorage.removeItem(STORAGE_KEY);
      setApplication(completed);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not confirm check-in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto my-12 max-w-lg space-y-4 rounded-2xl border border-sky-200 bg-white p-6">
      <h1 className="text-2xl font-bold text-sky-950">Volunteer check-in</h1>
      {loading || token === null ? <p role="status">Loading check-in…</p> : application ? (
        <div className="space-y-3">
          <p role="status">Attendance confirmed. {application.completed_hours} hour(s) credited for {application.opportunity_title}.</p>
          <Link href="/volunteer/certificates" className="font-semibold text-sky-800 underline">View your certificate</Link>
        </div>
      ) : !token ? <p>Scan the organiser&apos;s QR code with your phone camera to open check-in.</p>
        : !user ? <Link href="/login?next=%2Fattendance%2Fcheck-in" className="font-semibold text-sky-800 underline">Log in to check in</Link>
        : user.role !== "volunteer" ? <p>Sign in with the volunteer account selected for this drive.</p>
        : <button type="button" disabled={busy} onClick={checkIn} className="rounded bg-sky-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? "Confirming…" : "Confirm attendance"}</button>}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    </section>
  );
}
