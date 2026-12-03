"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

type Match = { id: string; title: string; reasons: string[] };
type Preferences = {
  availableHours: number | null;
  emailDigest: boolean;
  whatsappLinked: boolean;
  whatsappAvailable: boolean;
};

export function Recommendations() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [link, setLink] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [items, settings] = await Promise.all([
          api.request<Match[]>("/engagement/recommendations"),
          api.request<Preferences>("/engagement/preferences"),
        ]);
        if (active) {
          setMatches(items);
          setPreferences(settings);
        }
      } catch {
        if (active) setNotice("Could not load your recommendations.");
      }
    }
    void load();
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.removeEventListener("focus", load);
    };
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const rawHours = String(data.get("hours") ?? "");
    setBusy(true);
    try {
      const settings = await api.request<Preferences>("/engagement/preferences", {
        method: "PUT",
        body: JSON.stringify({ availableHours: rawHours ? Number(rawHours) : null, emailDigest: data.has("digest") }),
      });
      setPreferences(settings);
      setMatches(await api.request<Match[]>("/engagement/recommendations"));
      setNotice("Preferences saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save your preferences.");
    } finally {
      setBusy(false);
    }
  }

  async function manageWhatsApp() {
    setBusy(true);
    try {
      if (preferences?.whatsappLinked) {
        await api.request("/engagement/whatsapp/link", { method: "DELETE" });
        setPreferences({ ...preferences, whatsappLinked: false });
        setLink("");
        setNotice("WhatsApp alerts turned off.");
      } else {
        const result = await api.request<{ url: string }>("/engagement/whatsapp/link", { method: "POST" });
        setLink(result.url);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update WhatsApp.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-sky-200 bg-white p-6">
      <h2 className="text-xl font-bold text-slate-900">Recommended for you</h2>
      {matches.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((match) => (
            <li key={match.id} className="rounded-xl border border-sky-100 bg-sky-50 p-4">
              <Link className="font-semibold text-sky-800 hover:underline" href={`/opportunities/${match.id}`}>{match.title}</Link>
              <p className="mt-1 text-sm text-slate-600">{match.reasons.join(" · ")}</p>
            </li>
          ))}
        </ul>
      ) : preferences && <p className="mt-2 text-sm text-slate-600">No matching drives right now. Add your skills and city to improve matches.</p>}
      {preferences && (
        <>
          <form className="mt-5 flex flex-wrap items-end gap-4" onSubmit={save}>
            <label className="grid gap-1 text-sm text-slate-700">
              Available hours per week
              <input className="w-32 rounded-md border border-slate-300 px-3 py-2" name="hours" type="number" min="1" max="168" defaultValue={preferences.availableHours ?? ""} />
            </label>
            <label className="flex items-center gap-2 py-2 text-sm text-slate-700">
              <input name="digest" type="checkbox" defaultChecked={preferences.emailDigest} />
              Weekly email digest
            </label>
            <button className="rounded-md bg-sky-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={busy}>Save preferences</button>
          </form>
          {(preferences.whatsappAvailable || preferences.whatsappLinked) && (
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <button type="button" disabled={busy} onClick={manageWhatsApp} className="font-semibold text-sky-800 underline">
                {preferences.whatsappLinked ? "Unlink WhatsApp" : "Link WhatsApp for drive alerts"}
              </button>
              {link && !preferences.whatsappLinked && (
                <a href={link} target="_blank" rel="noreferrer" className="text-sky-800 underline">Open WhatsApp and send the linking message</a>
              )}
            </div>
          )}
        </>
      )}
      {notice && <p role="status" className="mt-3 text-sm text-slate-700">{notice}</p>}
    </section>
  );
}
