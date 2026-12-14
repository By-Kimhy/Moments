// The fuller invitation that Cambodian couples expect: the parents who invite, the couple's
// own words and photos, their story, a welcome, an apology for not inviting in person, a
// thank-you, contact numbers and a video. Stored as one JSON column on the event; every part
// is optional and the invitation leaves out what is empty (texts fall back to the defaults in
// the web app's translations).
import { z } from "zod";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

/** A photo by its number in the event's photo list (1 = the cover). */
const photoNumber = z.coerce
  .number()
  .int()
  .min(1, "Use a photo number from 1 to 12.")
  .max(12, "Use a photo number from 1 to 12.")
  .nullish()
  .transform((v) => v ?? null);

export const storyItemSchema = z.object({
  year: z.string().trim().min(1, "Give each part of the story a year or a date.").max(20),
  titleKm: z.string().trim().min(1, "Give each part of the story a title.").max(120),
  titleEn: text(120),
  textKm: text(600),
  textEn: text(600),
  photo: photoNumber,
});

export const invitationDetailsSchema = z.object({
  groomParentsKm: text(200),
  groomParentsEn: text(200),
  brideParentsKm: text(200),
  brideParentsEn: text(200),
  inviteKm: text(1000),
  inviteEn: text(1000),
  welcomeKm: text(1000),
  welcomeEn: text(1000),
  groomBioKm: text(300),
  groomBioEn: text(300),
  brideBioKm: text(300),
  brideBioEn: text(300),
  groomPhoto: photoNumber,
  bridePhoto: photoNumber,
  storyIntroKm: text(600),
  storyIntroEn: text(600),
  story: z.array(storyItemSchema).max(10).default([]),
  loveNoteKm: text(600),
  loveNoteEn: text(600),
  apologyKm: text(1000),
  apologyEn: text(1000),
  thanksKm: text(1000),
  thanksEn: text(1000),
  phones: z
    .array(z.string().trim().regex(/^\+?[0-9 ()-]{6,20}$/, "Enter phone numbers like 012 345 678."))
    .max(4)
    .default([]),
  videoUrl: text(500).refine((v) => v === null || /^https:\/\//.test(v), "Paste a link that starts with https://"),
});

export type InvitationDetails = z.infer<typeof invitationDetailsSchema>;
export type StoryItem = z.infer<typeof storyItemSchema>;

/** What is stored, read leniently: old events have {} and unknown keys are dropped. */
export function invitationDetails(value: unknown): InvitationDetails {
  const parsed = invitationDetailsSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : invitationDetailsSchema.parse({});
}
