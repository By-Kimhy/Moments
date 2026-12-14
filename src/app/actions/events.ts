"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { HostEvent } from "@api/contract";
import { type FormState, api, attempt, field } from "@/lib/api";
import { toIso } from "@/lib/dates";

const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * "07:00 | ពិធីហែជំនូន | Procession" per line → schedule items. A line starting with "#"
 * ("# ថ្ងៃទី១ · ១០ ធ្នូ | Day 1 · 10 December") starts a day; the items after it belong to it.
 */
function parseSchedule(text: string) {
  let day: { dayKm: string | null; dayEn: string | null } = { dayKm: null, dayEn: null };
  const items = [];
  for (const line of lines(text)) {
    if (line.startsWith("#")) {
      const [dayKm = "", dayEn = ""] = line.slice(1).split("|").map((p) => p.trim());
      day = { dayKm: dayKm || null, dayEn: dayEn || null };
      continue;
    }
    const [time = "", titleKm = "", titleEn = ""] = line.split("|").map((p) => p.trim());
    items.push({ time, titleKm, titleEn: titleEn || null, ...day });
  }
  return items;
}

/** "2019 | ការជួបគ្នា | We met | text | text | 3" per line → story chapters. */
function parseStory(text: string) {
  return lines(text).map((line) => {
    const [year = "", titleKm = "", titleEn = "", textKm = "", textEn = "", photo = ""] = line.split("|").map((p) => p.trim());
    return { year, titleKm, titleEn: titleEn || null, textKm: textKm || null, textEn: textEn || null, photo: photo || null };
  });
}

/** The fuller invitation's fields, all named "inv.<key>" in the form. */
const INVITATION_TEXT_FIELDS = [
  "groomParentsKm",
  "groomParentsEn",
  "brideParentsKm",
  "brideParentsEn",
  "inviteKm",
  "inviteEn",
  "welcomeKm",
  "welcomeEn",
  "groomBioKm",
  "groomBioEn",
  "brideBioKm",
  "brideBioEn",
  "groomPhoto",
  "bridePhoto",
  "storyIntroKm",
  "storyIntroEn",
  "loveNoteKm",
  "loveNoteEn",
  "apologyKm",
  "apologyEn",
  "thanksKm",
  "thanksEn",
  "videoUrl",
] as const;

function invitationBody(formData: FormData) {
  const body: Record<string, unknown> = Object.fromEntries(INVITATION_TEXT_FIELDS.map((k) => [k, field(formData, `inv.${k}`) || null]));
  body.story = parseStory(field(formData, "inv.story"));
  body.phones = lines(field(formData, "inv.phones"));
  return body;
}

const TEXT_FIELDS = [
  "titleKm",
  "titleEn",
  "groomNameKm",
  "groomNameEn",
  "brideNameKm",
  "brideNameEn",
  "venueKm",
  "venueEn",
  "mapUrl",
  "khqrAccountName",
  "templateId",
  "type",
  "slug",
  "descriptionKm",
  "descriptionEn",
] as const;

function eventBody(formData: FormData) {
  const body: Record<string, unknown> = Object.fromEntries(TEXT_FIELDS.map((k) => [k, field(formData, k)]));
  body.startsAt = toIso(field(formData, "date"), field(formData, "time"));
  body.schedule = parseSchedule(field(formData, "schedule"));
  if (formData.has("inv.story")) body.invitation = invitationBody(formData);
  if (formData.has("status")) body.status = field(formData, "status");
  return body;
}

// Keep what was typed, so a failed save doesn't empty the form.
const typed = (formData: FormData) =>
  Object.fromEntries([...formData.entries()].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));

// Schedule errors arrive per item ("schedule"), the fuller invitation's as "invitation"; dates
// arrive as "startsAt" but the form has "date".
function formErrors(errors?: Record<string, string[] | undefined>) {
  if (!errors) return errors;
  const { startsAt, ...rest } = errors;
  return { ...rest, date: startsAt };
}

export async function createEvent(_state: FormState, formData: FormData): Promise<FormState> {
  const result = await attempt(() => api.post<{ event: HostEvent }>("/events", eventBody(formData)));
  if (!result.ok) return { ...result.state, errors: formErrors(result.state.errors), values: typed(formData) };
  redirect(`/events/${result.data.event.id}`);
}

export async function updateEvent(eventId: string, _state: FormState, formData: FormData): Promise<FormState> {
  const result = await attempt(() => api.patch(`/events/${eventId}`, eventBody(formData)));
  if (!result.ok) return { ...result.state, errors: formErrors(result.state.errors), values: typed(formData) };
  redirect(`/events/${eventId}`);
}

export async function addCohost(eventId: string, _state: FormState, formData: FormData): Promise<FormState> {
  const body = { phone: field(formData, "phone"), name: field(formData, "name") };
  const result = await attempt(() => api.post(`/events/${eventId}/cohosts`, body));
  if (!result.ok) return { ...result.state, values: body };
  revalidatePath(`/events/${eventId}`);
  return { done: true };
}

export async function removeMember(eventId: string, memberId: string) {
  await api.delete(`/events/${eventId}/members/${memberId}`);
  revalidatePath(`/events/${eventId}`);
}

export async function rotateHelperCode(eventId: string) {
  await api.post(`/events/${eventId}/helper-code`);
  revalidatePath(`/events/${eventId}`);
}

export async function publishEvent(eventId: string) {
  await api.patch(`/events/${eventId}`, { status: "PUBLISHED" });
  revalidatePath(`/events/${eventId}`);
}
