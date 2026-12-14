"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * The closed invitation a guest sees first: the cover photo, the couple and the date, and their
 * own name, with a button to open it. The invitation is already on the page underneath (for
 * link previews, screen readers and people without JavaScript, who never see this cover).
 */
export function Envelope({ children, openLabel }: { children: ReactNode; openLabel: string }) {
  const [state, setState] = useState<"closed" | "opening" | "open">("closed");

  useEffect(() => {
    if (state === "open") return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [state]);

  if (state === "open") return null;
  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-[color-mix(in_srgb,var(--inv-bg)_70%,black)] transition-opacity duration-700 ${
        state === "opening" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      onTransitionEnd={(e) => e.target === e.currentTarget && state === "opening" && setState("open")}
    >
      <div className="relative flex h-full w-full max-w-[480px] flex-col items-center justify-end overflow-hidden bg-[var(--inv-bg)] text-center">
        {children}
        <button
          type="button"
          onClick={() => setState("opening")}
          className="relative z-10 mb-16 rounded-full border border-[var(--inv-accent)] bg-[var(--inv-accent)] px-8 py-3 text-base font-semibold text-[var(--inv-bg)] shadow-lg transition active:scale-95"
        >
          {openLabel} 💌
        </button>
      </div>
    </div>
  );
}
