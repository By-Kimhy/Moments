"use client";

import { useEffect, useState } from "react";
import { localDigits } from "@/lib/dates";

type Labels = { days: string; hours: string; mins: string; secs: string; married: string };

/** Days, hours, minutes and seconds to the wedding; after it starts, "We are married". */
export function Countdown({ startsAt, locale, labels }: { startsAt: string; locale: "km" | "en"; labels: Labels }) {
  // null until the browser has the time, so the server and the first render agree.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // The clock is this effect's job.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = now === null ? null : Math.max(0, new Date(startsAt).getTime() - now);
  if (left === 0) return <p className="text-lg font-semibold text-[var(--inv-accent)]">{labels.married}</p>;
  const s = Math.floor((left ?? 0) / 1000);
  const cells: [number, string][] = [
    [Math.floor(s / 86400), labels.days],
    [Math.floor((s % 86400) / 3600), labels.hours],
    [Math.floor((s % 3600) / 60), labels.mins],
    [s % 60, labels.secs],
  ];
  return (
    <div className="grid w-full max-w-xs grid-cols-4 gap-2" role="timer">
      {cells.map(([value, label]) => (
        <div key={label} className="flex flex-col items-center rounded-xl border border-[color-mix(in_srgb,var(--inv-accent)_45%,transparent)] py-2">
          <span className="text-2xl font-semibold tabular-nums text-[var(--inv-accent)]">
            {left === null ? "–" : localDigits(String(value).padStart(2, "0"), locale)}
          </span>
          <span className="text-xs opacity-75">{label}</span>
        </div>
      ))}
    </div>
  );
}
