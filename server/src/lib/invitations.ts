// What a guest sees when they open their invitation link, and the RSVP rules.
import type { Event, Guest, Organization, Template } from "@prisma/client";
import { plannerBranding } from "./organizations.js";
import { photoWallOpen } from "./photo-wall.js";
import { featuresOf } from "./plans.js";
import { z } from "zod";
import type { Photo, ScheduleItem } from "./events.js";
import { invitationDetails } from "./invitation-details.js";

export type TemplateConfig = {
  background: string;
  accent: string;
  text: string;
  headingFont: string;
  bodyFont: string;
  /** A decoration above and below the names (see the web app's ornaments). */
  ornament?: "kbach" | "lotus" | "angkor" | "romdoul" | "naga" | "palm" | "stars" | "rings" | "champa";
  /** A faint woven-silk background behind the whole page. */
  pattern?: "silk";
  /** How the top of the invitation is arranged (see the web app's hero layouts). */
  layout?: "classic" | "plain" | "frame" | "arch" | "monogram" | "split" | "ribbon" | "poster" | "stitched";
};

const DEFAULT_TEMPLATE = {
  slug: "traditional",
  style: "TRADITIONAL" as const,
  config: { background: "#7a1f1f", accent: "#d4a73c", text: "#fff8e7", headingFont: "Moul", bodyFont: "Battambang" } as TemplateConfig,
};

/** Replies are accepted until the event starts, and never once it is archived. */
export const rsvpOpen = (event: Pick<Event, "status" | "startsAt">, now = new Date()) =>
  event.status !== "ARCHIVED" && now < event.startsAt;

/** The event as guests see it: no helper code, no internal ids beyond what the page needs. */
export const publicEventView = (e: Event & { template: Template | null; organization?: Organization | null }) => ({
  id: e.id,
  status: e.status,
  titleKm: e.titleKm,
  titleEn: e.titleEn,
  brideNameKm: e.brideNameKm,
  brideNameEn: e.brideNameEn,
  groomNameKm: e.groomNameKm,
  groomNameEn: e.groomNameEn,
  startsAt: e.startsAt,
  venueKm: e.venueKm,
  venueEn: e.venueEn,
  mapUrl: e.mapUrl,
  schedule: e.schedule as ScheduleItem[],
  invitation: invitationDetails(e.invitation),
  photos: e.photos as Photo[],
  khqrImageKey: e.khqrImageKey,
  khqrAccountName: e.khqrAccountName,
  template: e.template
    ? { slug: e.template.slug, style: e.template.style, config: e.template.config as TemplateConfig }
    : DEFAULT_TEMPLATE,
  rsvpOpen: rsvpOpen(e),
  // "Planned by …" instead of the Moments footer, when a planner runs the event.
  planner: plannerBranding(e.organization ?? null),
  // The free plan shows the Moments credit at the foot of the invitation.
  branding: featuresOf(e).branding,
  // Guests can send photos to the wall now.
  photoWall: featuresOf(e).photoWall && photoWallOpen(e),
});

export const publicGuestView = (g: Guest & { table?: { name: string } | null }) => ({
  name: g.name,
  nameAlt: g.nameAlt,
  side: g.side,
  invitedCount: g.invitedCount,
  rsvpStatus: g.rsvpStatus,
  rsvpCount: g.rsvpCount,
  rsvpMessage: g.rsvpMessage,
  tableName: g.table?.name ?? null,
});

export const rsvpSchema = z.object({
  status: z.enum(["ATTENDING", "DECLINED"], { message: "Choose whether you are coming." }),
  count: z.coerce.number().int().min(1, "At least 1 person.").max(50).optional(),
  message: z
    .string()
    .trim()
    .max(500, "Keep the message under 500 characters.")
    .nullish()
    .transform((v) => v || null),
});
