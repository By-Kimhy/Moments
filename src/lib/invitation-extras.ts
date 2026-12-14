// Small helpers for the invitation's date, map, calendar and video sections. Pure functions, so
// both the page (server) and its client parts can use them.

const TZ = "Asia/Phnom_Penh";

/** The wedding day's year, month (1–12) and day, in Phnom Penh. */
export function localDay(d: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** The weeks of the wedding's month, Monday first; null for the blank cells. */
export function monthGrid(year: number, month: number): (number | null)[][] {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0 = Sunday
  const lead = (first + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** "ធ្នូ ២០២៦" / "December 2026". */
export function monthTitle(year: number, month: number, locale: "km" | "en") {
  return new Intl.DateTimeFormat(locale === "km" ? "km-KH-u-nu-khmr" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 15)),
  );
}

export const WEEKDAYS = {
  km: ["ច", "អ", "ពុ", "ព្រ", "សុ", "ស", "អា"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

const calStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** A Google Calendar link that adds the wedding (assumed to last five hours). */
export function googleCalendarUrl(start: Date, title: string, location: string) {
  const end = new Date(start.getTime() + 5 * 60 * 60 * 1000);
  const params = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${calStamp(start)}/${calStamp(end)}`, location, ctz: TZ });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** An .ics file as a data: link, for Apple and other calendars. */
export function icsDataUrl(start: Date, title: string, location: string) {
  const end = new Date(start.getTime() + 5 * 60 * 60 * 1000);
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Moments//Invitation//EN",
    "BEGIN:VEVENT",
    `UID:${calStamp(start)}-${encodeURIComponent(title).slice(0, 40)}@moments`,
    `DTSTAMP:${calStamp(start)}`,
    `DTSTART:${calStamp(start)}`,
    `DTEND:${calStamp(end)}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

/**
 * A Google Maps embed for the venue: the coordinates in the host's map link when it has them
 * (…@11.46,104.50…, ?q=11.46,104.50, ?query=…, ?ll=…), else the venue's name.
 */
export function mapEmbedUrl(mapUrl: string | null, venue: string) {
  const coords = mapUrl?.match(/(?:@|[?&](?:q|query|ll)=)(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  const q = coords ? `${coords[1]},${coords[2]}` : venue;
  if (!q) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;
}

/** A link the host pasted, as something the page can play. */
export function videoSource(url: string | null): { kind: "youtube" | "file"; src: string } | null {
  if (!url) return null;
  const yt = url.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&playsinline=1` };
  if (/^https:\/\/\S+\.(mp4|webm|mov)(\?\S*)?$/i.test(url)) return { kind: "file", src: url };
  return null;
}

/** "0123 456 78" → "tel:+85512345678"; numbers already with a country code stay as they are. */
export function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("0")) return `tel:+855${digits.slice(1)}`;
  return `tel:${digits}`;
}
