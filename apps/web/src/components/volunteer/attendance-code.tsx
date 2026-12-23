"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import qrcodegen from "@/lib/vendor/qrcodegen";

export function AttendanceCode({ driveId }: { driveId: string }) {
  const [result, setResult] = useState<{ url: string; expires: Date }>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const hours = Number(new FormData(event.currentTarget).get("hours"));
    setBusy(true);
    setNotice("");
    try {
      const code = await api.request<{ token: string; expiresInSeconds: number }>(
        `/applications/opportunity/${driveId}/attendance-code`,
        { method: "POST", body: JSON.stringify({ hours }) },
      );
      const url = new URL("/attendance/check-in", window.location.origin);
      url.hash = code.token;
      setResult({ url: url.href, expires: new Date(Date.now() + code.expiresInSeconds * 1000) });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not generate a check-in code.");
    } finally {
      setBusy(false);
    }
  }

  const code = result && qrcodegen.QrCode.encodeText(result.url, qrcodegen.QrCode.Ecc.LOW);
  const modules: string[] = [];
  if (code) {
    for (let row = 0; row < code.size; row++) {
      for (let col = 0; col < code.size; col++) {
        if (code.getModule(col, row)) modules.push(`M${col} ${row}h1v1h-1z`);
      }
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-sky-200 bg-white p-4">
      <h3 className="font-semibold text-slate-900">Drive check-in</h3>
      <p className="text-sm text-slate-600">Generate the QR code when volunteers are ready to confirm attendance and receive credit for the drive.</p>
      <form onSubmit={generate} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Hours to credit per volunteer
          <input name="hours" type="number" min="1" max="24" required className="w-28 rounded border border-slate-300 px-2 py-1" />
        </label>
        <button disabled={busy} className="rounded bg-sky-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {result ? "Generate a new code" : "Generate QR code"}
        </button>
      </form>
      {result && code && (
        <div className="space-y-2">
          <svg role="img" aria-label="Drive check-in QR code" viewBox={`-4 -4 ${code.size + 8} ${code.size + 8}`} shapeRendering="crispEdges" className="w-64 max-w-full bg-white">
            <path fill="black" d={modules.join("")} />
          </svg>
          <p className="text-sm">Expires at {result.expires.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Selected volunteers can scan it with their phone camera.</p>
          <label className="grid max-w-md gap-1 text-sm">
            Check-in link
            <input readOnly value={result.url} className="rounded border border-slate-300 px-2 py-1" onFocus={(event) => event.currentTarget.select()} />
          </label>
        </div>
      )}
      {notice && <p role="alert" className="text-sm text-red-800">{notice}</p>}
    </section>
  );
}
