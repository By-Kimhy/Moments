// The invitation guests see, laid out like the invitations Cambodian couples share today: a
// closed cover with their name, then the welcome, the parents who invite, the couple, their
// story, the date with a calendar and a countdown, the place on a map, the programme day by
// day, the reply, photos, gift and entry QR, and the families' apology and thanks.
// Colours, fonts, the ornament and the top's layout come from the template; every section the
// host left empty is left out (texts fall back to the default wording in the translations).
import type { CSSProperties, ReactNode } from "react";
import type { GuestGift, InvitationEvent, InvitationGuest, ScheduleItem } from "@api/contract";
import type { Messages } from "@/i18n/km";
import { invitationDate, localDigits } from "@/lib/dates";
import {
  WEEKDAYS,
  googleCalendarUrl,
  icsDataUrl,
  localDay,
  mapEmbedUrl,
  monthGrid,
  monthTitle,
  telHref,
  videoSource,
} from "@/lib/invitation-extras";
import { Countdown } from "./countdown";
import { Envelope } from "./envelope";
import { GuestGiftForm } from "./guest-gift-form";
import { PhotoWall } from "./photo-wall";
import { WishForm } from "./wish-form";
import { FONT_CLASS } from "./fonts";
import { Hero } from "./hero";
import { Ornament } from "./ornaments";
import { RsvpForm } from "./rsvp-form";

const fileUrl = (key: string) => `/api/files/${key}`;

/** A faint diamond weave in the accent colour, like Khmer silk (hol). */
const SILK: CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(45deg, color-mix(in srgb, var(--inv-accent) 9%, transparent) 0 2px, transparent 2px 14px), repeating-linear-gradient(-45deg, color-mix(in srgb, var(--inv-accent) 9%, transparent) 0 2px, transparent 2px 14px)",
};

type Props = {
  event: InvitationEvent;
  guest: InvitationGuest;
  gifts: GuestGift[];
  /** After the wedding: the thank-you text for this guest; replaces the reply and entry QR. */
  thankYou?: string | null;
  token: string | null; // null for the host's preview
  locale: "km" | "en";
  t: Messages["invite"];
  langSwitch: ReactNode;
  notice?: string;
};

/** Consecutive schedule items that share a day heading. */
function byDay(items: ScheduleItem[]) {
  const days: { dayKm: string | null; dayEn: string | null; items: ScheduleItem[] }[] = [];
  for (const item of items) {
    const last = days.at(-1);
    const dayKm = item.dayKm ?? null;
    const dayEn = item.dayEn ?? null;
    if (last && last.dayKm === dayKm && last.dayEn === dayEn) last.items.push(item);
    else days.push({ dayKm, dayEn, items: [item] });
  }
  return days;
}

export function Invitation({ event, guest, gifts, thankYou, token, locale, t, langSwitch, notice }: Props) {
  const { style, config } = event.template;
  const inv = event.invitation;
  const km = locale === "km";
  const pick = (kmText: string | null | undefined, enText: string | null | undefined) => (km ? kmText || enText : enText || kmText) ?? "";
  const groom = pick(event.groomNameKm, event.groomNameEn);
  const bride = pick(event.brideNameKm, event.brideNameEn);
  const title = pick(event.titleKm, event.titleEn);
  const couple = groom && bride ? `${groom} ${t.and} ${bride}` : groom || bride || title;
  const venue = pick(event.venueKm, event.venueEn);
  const guestName = km ? guest.name : guest.nameAlt || guest.name;
  const startsAt = new Date(event.startsAt);
  const { date, time } = invitationDate(startsAt, locale);
  const [cover, ...gallery] = event.photos;
  const photo = (n: number | null) => (n ? (event.photos[n - 1]?.key ?? null) : null);
  const heading = FONT_CLASS[config.headingFont] ?? "font-moul";
  const body = FONT_CLASS[config.bodyFont] ?? "font-sans";
  const theme = {
    "--inv-bg": config.background,
    "--inv-accent": config.accent,
    "--inv-text": config.text,
  } as CSSProperties;

  const card = "w-full rounded-2xl p-5 bg-[color-mix(in_srgb,var(--inv-text)_7%,transparent)]";
  const sectionTitle = `${heading} text-xl leading-relaxed text-[var(--inv-accent)]`;
  const button =
    "inline-flex items-center justify-center rounded-full border border-[var(--inv-accent)] px-4 py-2 text-sm text-[var(--inv-accent)] transition active:scale-95";

  /** One part of the invitation: the ornament, a title and its content, centred. */
  const section = (name: string, sectionHeading: string | null, children: ReactNode, tinted = false) => (
    <section
      data-section={name}
      className={`flex flex-col items-center gap-4 px-5 py-10 text-center ${tinted ? "bg-[color-mix(in_srgb,var(--inv-text)_5%,transparent)]" : ""}`}
    >
      {sectionHeading && (
        <>
          <Ornament name={config.ornament ?? "kbach"} />
          <h2 className={sectionTitle}>{sectionHeading}</h2>
        </>
      )}
      {children}
    </section>
  );

  const groomParents = pick(inv.groomParentsKm, inv.groomParentsEn);
  const brideParents = pick(inv.brideParentsKm, inv.brideParentsEn);
  const parentLines = (names: string) =>
    names
      .split(/\s*(?:&|និង|\band\b)\s*/)
      .filter(Boolean)
      .map((name) => (
        <span key={name} className="block">
          {name}
        </span>
      ));
  const groomBio = pick(inv.groomBioKm, inv.groomBioEn);
  const brideBio = pick(inv.brideBioKm, inv.brideBioEn);
  const groomPhoto = photo(inv.groomPhoto);
  const bridePhoto = photo(inv.bridePhoto);
  const storyIntro = pick(inv.storyIntroKm, inv.storyIntroEn);
  const loveNote = pick(inv.loveNoteKm, inv.loveNoteEn);
  const video = videoSource(inv.videoUrl);
  const mapEmbed = mapEmbedUrl(event.mapUrl, pick(event.venueEn, event.venueKm));
  const day = localDay(startsAt);
  const weeks = monthGrid(day.year, day.month);
  const calendarLocation = [venue, event.mapUrl].filter(Boolean).join(" · ");
  const person = (role: string, name: string, bio: string, photoKey: string | null, reverse: boolean) =>
    name && (
      <div className={`flex w-full items-center gap-4 ${reverse ? "flex-row-reverse text-right" : "text-left"}`}>
        {photoKey && (
          // eslint-disable-next-line @next/next/no-img-element -- stored photos are already resized WebP
          <img
            src={fileUrl(photoKey)}
            alt={name}
            loading="lazy"
            className="aspect-[3/4] w-2/5 shrink-0 rounded-t-full border-2 border-[var(--inv-accent)] object-cover"
          />
        )}
        <div className={`flex min-w-0 flex-1 flex-col gap-1 ${photoKey ? "" : "items-center text-center"}`}>
          <p className="text-xs uppercase tracking-widest opacity-70">{role}</p>
          <p className={`${heading} break-words text-xl text-[var(--inv-accent)]`}>{name}</p>
          {bio && <p className="whitespace-pre-line text-sm leading-relaxed opacity-90">{bio}</p>}
        </div>
      </div>
    );

  return (
    <div style={theme} className={`${body} flex min-h-full flex-1 justify-center bg-[color-mix(in_srgb,var(--inv-bg)_70%,black)]`}>
      <div
        style={config.pattern === "silk" ? SILK : undefined}
        className="relative flex w-full max-w-[480px] flex-col overflow-x-hidden bg-[var(--inv-bg)] text-[var(--inv-text)] shadow-2xl"
      >
        {!thankYou && (
          <Envelope openLabel={t.openInvite}>
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element -- stored photos are already resized WebP
              <img src={fileUrl(cover.key)} alt="" className="absolute inset-0 h-full w-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--inv-bg)] via-[color-mix(in_srgb,var(--inv-bg)_55%,transparent)] to-transparent" />
            <div className="relative z-10 flex flex-col items-center gap-3 px-6 pb-6">
              <Ornament name={config.ornament ?? "kbach"} />
              <p className="text-sm tracking-widest opacity-90">{t.weddingOf}</p>
              <p className={`${heading} text-3xl leading-relaxed text-[var(--inv-accent)]`}>
                {groom && bride ? (
                  <>
                    <span className="block">{groom}</span>
                    <span className="block text-xl">{t.and}</span>
                    <span className="block">{bride}</span>
                  </>
                ) : (
                  couple
                )}
              </p>
              <p className="text-sm">{date}</p>
              <p className="mt-2 text-sm opacity-80">{t.dear}</p>
              <p className={`${heading} text-xl`}>{guestName}</p>
            </div>
          </Envelope>
        )}

        {notice && <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">{notice}</p>}

        <div className="flex flex-col gap-6 px-4 pb-6 pt-4">
          <div className="flex justify-end">{langSwitch}</div>
          <Hero
            layout={config.layout ?? (style === "MODERN" ? "arch" : style === "MINIMAL" ? "plain" : "classic")}
            ornament={config.ornament}
            heading={heading}
            coverKey={cover?.key ?? null}
            guestName={guestName}
            tableName={guest.tableName}
            groom={groom}
            bride={bride}
            title={title}
            locale={locale}
            t={t}
          />
        </div>

        {thankYou &&
          section(
            "thank-you",
            `🙏 ${t.thankYou}`,
            <p className="whitespace-pre-line">{thankYou}</p>,
            true,
          )}

        {/* Welcome, and the couple's video. */}
        {section(
          "welcome",
          t.welcomeTitle,
          <>
            {video?.kind === "youtube" && (
              <iframe
                src={video.src}
                title={t.video}
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full rounded-2xl"
              />
            )}
            {video?.kind === "file" && (
              <video src={video.src} poster={cover ? fileUrl(cover.key) : undefined} controls playsInline className="w-full rounded-2xl" />
            )}
            <p className="whitespace-pre-line leading-relaxed">{pick(inv.welcomeKm, inv.welcomeEn) || t.welcomeDefault}</p>
          </>,
        )}

        {/* The parents who invite. */}
        {(groomParents || brideParents) &&
          section(
            "parents",
            null,
            <>
              <div className="grid w-full grid-cols-2 gap-4">
                {[
                  [t.parentsOfGroom, groomParents],
                  [t.parentsOfBride, brideParents],
                ].map(([label, names]) => (
                  <div key={label} className="flex flex-col gap-2">
                    <p className="text-xs uppercase tracking-widest text-[var(--inv-accent)]">{label}</p>
                    <p className="text-sm font-semibold leading-relaxed">{names ? parentLines(names) : "—"}</p>
                  </div>
                ))}
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed opacity-90">{pick(inv.inviteKm, inv.inviteEn) || t.inviteDefault}</p>
              <p className={`${heading} text-2xl leading-relaxed text-[var(--inv-accent)]`}>{couple}</p>
            </>,
            true,
          )}

        {/* The couple, in their own words. */}
        {(groomBio || brideBio || groomPhoto || bridePhoto) &&
          section(
            "couple",
            t.introducing,
            <div className="flex w-full flex-col gap-8">
              {person(t.bride, bride, brideBio, bridePhoto, false)}
              {person(t.groom, groom, groomBio, groomPhoto, true)}
            </div>,
          )}

        {/* Their story, as a timeline. */}
        {(inv.story.length > 0 || storyIntro || loveNote) &&
          section(
            "story",
            t.ourStory,
            <>
              {storyIntro && <p className="whitespace-pre-line leading-relaxed opacity-90">{storyIntro}</p>}
              {inv.story.length > 0 && (
                <ol className="relative flex w-full flex-col gap-8 border-l-2 border-[color-mix(in_srgb,var(--inv-accent)_50%,transparent)] pl-6 text-left">
                  {inv.story.map((chapter, i) => {
                    const key = photo(chapter.photo);
                    const text = pick(chapter.textKm, chapter.textEn);
                    return (
                      <li key={i} className="relative flex flex-col gap-2">
                        <span className="absolute -left-[33px] top-1 size-4 rounded-full border-2 border-[var(--inv-bg)] bg-[var(--inv-accent)]" />
                        <span className="text-sm font-semibold tracking-widest text-[var(--inv-accent)]">{localDigits(chapter.year, locale)}</span>
                        <span className={`${heading} text-lg`}>{pick(chapter.titleKm, chapter.titleEn)}</span>
                        {key && (
                          // eslint-disable-next-line @next/next/no-img-element -- stored photos are already resized WebP
                          <img src={fileUrl(key)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                        )}
                        {text && <p className="whitespace-pre-line text-sm leading-relaxed opacity-90">{text}</p>}
                      </li>
                    );
                  })}
                </ol>
              )}
              {loveNote && (
                <blockquote className={`${heading} whitespace-pre-line text-lg leading-loose text-[var(--inv-accent)]`}>{loveNote}</blockquote>
              )}
            </>,
            true,
          )}

        {/* The date: a calendar page with the day marked, a countdown, and save-the-date links. */}
        {section(
          "date",
          t.weddingDate,
          <>
            <div>
              <p className="text-lg font-semibold">{date}</p>
              <p>
                {t.time} {time}
              </p>
            </div>
            <div className={`${card} max-w-xs`}>
              <p className={`${heading} mb-3 text-[var(--inv-accent)]`}>{monthTitle(day.year, day.month, locale)}</p>
              <table className="w-full table-fixed text-center text-sm">
                <thead>
                  <tr>
                    {WEEKDAYS[locale].map((d) => (
                      <th key={d} className="pb-2 text-xs font-normal opacity-70">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {weeks.map((week, w) => (
                    <tr key={w}>
                      {week.map((d, i) => (
                        <td key={i} className="py-1">
                          {d && (
                            <span
                              className={`mx-auto flex size-8 items-center justify-center rounded-full ${
                                d === day.day ? "bg-[var(--inv-accent)] font-bold text-[var(--inv-bg)]" : ""
                              }`}
                              aria-current={d === day.day ? "date" : undefined}
                            >
                              {d === day.day ? "♥" : localDigits(String(d), locale)}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm opacity-80">{t.countdown}</p>
            <Countdown
              startsAt={startsAt.toISOString()}
              locale={locale}
              labels={{ days: t.days, hours: t.hours, mins: t.mins, secs: t.secs, married: t.married }}
            />
            <p className="text-sm opacity-80">{t.saveDate}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <a href={googleCalendarUrl(startsAt, couple, calendarLocation)} target="_blank" rel="noreferrer" className={button}>
                {t.googleCal}
              </a>
              <a href={icsDataUrl(startsAt, couple, calendarLocation)} download="wedding.ics" className={button}>
                {t.otherCal}
              </a>
            </div>
          </>,
        )}

        {/* Where: the venue on a map, directions, and who to call. */}
        {(venue || event.mapUrl || inv.phones.length > 0) &&
          section(
            "location",
            t.location,
            <>
              {venue && <p className="whitespace-pre-line font-semibold leading-relaxed">{venue}</p>}
              {mapEmbed && (
                <iframe
                  src={mapEmbed}
                  title={t.location}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="aspect-[4/3] w-full rounded-2xl border-0"
                />
              )}
              {event.mapUrl && (
                <a href={event.mapUrl} target="_blank" rel="noreferrer" className={button}>
                  {t.directions}
                </a>
              )}
              {inv.phones.length > 0 && (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-xs uppercase tracking-widest opacity-70">{t.contact}</p>
                  <ul className="flex flex-wrap justify-center gap-2">
                    {inv.phones.map((p) => (
                      <li key={p}>
                        <a href={telHref(p)} className={button}>
                          ☎ {localDigits(p, locale)}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>,
            true,
          )}

        {/* The programme, day by day. */}
        {event.schedule.length > 0 &&
          section(
            "schedule",
            t.schedule,
            <div className="flex w-full flex-col gap-6">
              {byDay(event.schedule).map((d, n) => (
                <div key={n} className="flex flex-col gap-3">
                  {(d.dayKm || d.dayEn) && (
                    <p className="self-center rounded-full bg-[var(--inv-accent)] px-4 py-1 text-sm font-semibold text-[var(--inv-bg)]">
                      {pick(d.dayKm, d.dayEn)}
                    </p>
                  )}
                  <ol className="flex flex-col text-left">
                    {d.items.map((item, i) => (
                      <li key={i} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <span className="mt-1.5 size-3 shrink-0 rounded-full bg-[var(--inv-accent)]" />
                          {i < d.items.length - 1 && <span className="w-px flex-1 bg-[color-mix(in_srgb,var(--inv-accent)_50%,transparent)]" />}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col pb-4">
                          <span className="text-sm font-semibold text-[var(--inv-accent)]">{localDigits(item.time, locale)}</span>
                          <span className="break-words">{pick(item.titleKm, item.titleEn)}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>,
          )}

        {!thankYou &&
          section(
            "rsvp",
            t.rsvpTitle,
            <div className={`${card} text-left`}>
              <RsvpForm token={token} guest={guest} open={event.rsvpOpen} language={locale} t={t} />
            </div>,
            true,
          )}

        {gallery.length > 0 &&
          section(
            "photos",
            t.photos,
            <div className="grid w-full grid-cols-2 gap-2">
              {gallery.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- stored photos are already resized WebP
                <img
                  key={p.key}
                  src={fileUrl(p.key)}
                  alt=""
                  loading="lazy"
                  className={`w-full rounded-xl object-cover ${i % 3 === 0 ? "col-span-2 aspect-[4/3]" : "aspect-square"}`}
                />
              ))}
            </div>,
          )}

        {token &&
          event.status !== "ARCHIVED" &&
          section(
            "wishes",
            t.wishTitle,
            <div className={`${card} text-left`}>
              <WishForm token={token} t={t} />
            </div>,
            true,
          )}

        {token &&
          event.photoWall &&
          section(
            "photo-wall",
            t.wallTitle,
            <div className={`${card} text-left`}>
              <PhotoWall token={token} t={t} />
            </div>,
          )}

        {event.khqrImageKey &&
          section(
            "gift",
            t.gift,
            <>
              <p className="text-sm opacity-80">{t.giftHint}</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- the QR must not be re-compressed */}
              <img src={fileUrl(event.khqrImageKey)} alt="KHQR" className="w-56 rounded-xl bg-white p-2" />
              {event.khqrAccountName && (
                <p className="text-sm">
                  {t.accountName}: <span className="font-semibold">{event.khqrAccountName}</span>
                </p>
              )}
              <a href={fileUrl(event.khqrImageKey)} download="khqr.png" className={button}>
                {t.saveQr}
              </a>
              {token && event.status !== "ARCHIVED" && (
                <div className="w-full text-left">
                  <GuestGiftForm token={token} gifts={gifts} language={locale} t={t} />
                </div>
              )}
            </>,
            true,
          )}

        {token &&
          !thankYou &&
          section(
            "entry",
            t.entry,
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG from the API */}
              <img src={`/api/invitations/${token}/qr.svg`} alt="QR" className="w-44 rounded-xl bg-white p-2" />
              <p className="text-sm opacity-80">{t.entryHint}</p>
            </>,
          )}

        {/* The families' apology for not inviting in person, and their thanks. */}
        {section(
          "thanks",
          t.thanksTitle,
          <>
            {!thankYou && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-[var(--inv-accent)]">{t.apologyTitle}</p>
                <p className="whitespace-pre-line text-sm leading-relaxed opacity-90">{pick(inv.apologyKm, inv.apologyEn) || t.apologyDefault}</p>
              </div>
            )}
            <p className="whitespace-pre-line text-sm leading-relaxed opacity-90">{pick(inv.thanksKm, inv.thanksEn) || t.thanksDefault}</p>
            <p className="text-sm opacity-80">{t.withLove}</p>
            <p className={`${heading} text-2xl leading-relaxed text-[var(--inv-accent)]`}>{couple}</p>
            <Ornament name={config.ornament ?? "kbach"} flip />
          </>,
          true,
        )}

        <div className="px-5 py-6">
          {event.planner ? (
            <div className="flex flex-col items-center gap-2 text-center text-xs opacity-80">
              {event.planner.logoKey && (
                // eslint-disable-next-line @next/next/no-img-element -- stored logo, already resized
                <img src={fileUrl(event.planner.logoKey)} alt="" className="size-12 rounded-lg object-cover" />
              )}
              <span>{t.plannedBy.replace("{name}", event.planner.name)}</span>
            </div>
          ) : (
            event.branding && <p className="text-center text-xs opacity-60">{t.footer}</p>
          )}
        </div>
      </div>
    </div>
  );
}
