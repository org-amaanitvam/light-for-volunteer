"use client";

import { useSyncExternalStore } from "react";
import styles from "./lumi.module.css";

export type LumiPose = "wave" | "cheer" | "share" | "lead";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function getMotionPreference() {
  return window.matchMedia(motionQuery).matches;
}
function getServerMotionPreference() {
  return true;
}

export function useLumiReducedMotion() {
  return useSyncExternalStore(subscribeToMotion, getMotionPreference, getServerMotionPreference);
}

function RotateMotion({ enabled, values }: { enabled: boolean; values: string }) {
  return enabled ? <animateTransform attributeName="transform" type="rotate" values={values} dur="1.1s" repeatCount="indefinite" /> : null;
}

function Sparkle({ enabled, delay = "0s" }: { enabled: boolean; delay?: string }) {
  return enabled ? <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" begin={delay} repeatCount="indefinite" /> : null;
}

/** Artwork adapted from the supplied official Lumi mascot HTML. */
export function Lumi({ pose = "wave", className = "" }: { pose?: LumiPose; className?: string }) {
  const reducedMotion = useLumiReducedMotion();
  const animated = !reducedMotion;
  return (
    <svg viewBox="-20 0 240 262" className={`${styles.lumi} ${className}`} aria-hidden="true" focusable="false">
      <ellipse cx="100" cy="240" rx="62" ry="7" fill="#0b2a6b" opacity=".12" />
      <path d="M18 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffb52e"><Sparkle enabled={animated} /></path>
      <path d="M182 60l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#1e90ff"><Sparkle enabled={animated} delay=".6s" /></path>
      <circle cx="200" cy="140" r="4" fill="#ffb52e"><Sparkle enabled={animated} delay="1.1s" /></circle>
      <g>
        {animated && <animateTransform attributeName="transform" type="translate" values={pose === "cheer" ? "0 0;0 -14;0 0" : "0 0;0 -7;0 0"} keyTimes={pose === "cheer" ? "0;.45;1" : "0;.5;1"} calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1" dur={pose === "cheer" ? "1s" : "2.4s"} repeatCount="indefinite" />}
        <g transform={`translate(42 128) rotate(${pose === "lead" ? -25 : pose === "cheer" ? -22 : -155})`}>
          <g>
          <RotateMotion enabled={animated && pose === "cheer"} values="10;-16;10" />
          <Arm />
          {pose === "lead" && <g transform="rotate(22)"><path d="M0 -60v-50" stroke="#0b2a6b" strokeWidth="4" /><path d="M0 -110h34l-8 9 8 9H0z" fill="#ffb52e" stroke="#0b2a6b" strokeWidth="3" strokeLinejoin="round" /></g>}
          </g>
        </g>
        <g transform={`translate(158 128) rotate(${pose === "lead" ? 155 : pose === "share" ? 32 : 22})`}>
          <g>
            <RotateMotion enabled={animated && pose !== "lead"} values={pose === "cheer" ? "16;-10;16" : pose === "share" ? "-4;6;-4" : "-4;26;-4"} />
            <Arm />
            {pose === "share" && <path transform="translate(0 -80) rotate(-32)" d="M0 8C-14 -2-10 -14-2 -13C2 -12 0 -9 0 -9C0 -9 -2 -12 2 -13C10 -14 14 -2 0 8Z" fill="#e0556b" stroke="#0b2a6b" strokeWidth="2.5" />}
          </g>
        </g>
        <rect x="76" y="172" width="48" height="22" rx="7" fill="#1e90ff" stroke="#0b2a6b" strokeWidth="4" />
        <path d="M84 183h32" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M88 194l-2 34m26-34 2 34" stroke="#0b2a6b" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="84" cy="231" rx="10" ry="5" fill="#0b2a6b" />
        <ellipse cx="116" cy="231" rx="10" ry="5" fill="#0b2a6b" />
        <g transform="translate(100 56)">
          <g>
          {animated && <animateTransform attributeName="transform" type="scale" values="1 1;1.07 1.14;.96 .94;1 1" dur="1.4s" repeatCount="indefinite" />}
          <path d="M0 -42C12 -26 20 -18 14 -6C10 2 -10 2 -14 -6C-20 -18 -8 -28 0 -42Z" fill="#ffb52e" stroke="#0b2a6b" strokeWidth="3" strokeLinejoin="round" />
          <path d="M0 -24C6 -16 8 -10 4 -4C0 -1 -4 -3 -5 -8C-6 -14 -2 -18 0 -24Z" fill="#ffe08a" />
          </g>
        </g>
        <ellipse cx="100" cy="115" rx="60" ry="62" fill="#fff" stroke="#0b2a6b" strokeWidth="4.5" />
        <path d="M62 84Q72 70 88 66" stroke="#cfe3ff" strokeWidth="6" fill="none" strokeLinecap="round" />
        {[80, 120].map((x) => <g key={x} transform={`translate(${x} 108)`}><g>
          {animated && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .12;1 1;1 1" keyTimes="0;.88;.92;.96;1" dur="4s" repeatCount="indefinite" />}
          <circle cx="0" cy="0" r="6.5" fill="#0b2a6b" /><circle cx="2" cy="-2.5" r="2" fill="#fff" />
        </g></g>)}
        <circle cx="68" cy="127" r="8" fill="#ff9fb4" opacity=".7" />
        <circle cx="132" cy="127" r="8" fill="#ff9fb4" opacity=".7" />
        <path d="M84 128Q100 146 116 128" stroke="#0b2a6b" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Arm() {
  return <><line x1="0" y1="0" x2="0" y2="-54" stroke="#0b2a6b" strokeWidth="5" strokeLinecap="round" /><circle cx="0" cy="-60" r="7" fill="#fff" stroke="#0b2a6b" strokeWidth="3.5" /></>;
}
