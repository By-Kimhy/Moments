"use client";

import { useActionState } from "react";
import type { HostEvent, ScheduleItem } from "@api/contract";
import { Errors, Field, Message, Select, TextArea, buttonClass } from "@/components/form";
import { TemplatePicker, type TemplateOption } from "@/components/template-picker";
import type { FormState } from "@/lib/api";
import type { Messages } from "@/i18n/km";

type InvitationTextKey = Exclude<keyof HostEvent["invitation"], "story" | "phones">;

/** Schedule items back to the form's lines, with a "#" line where a new day starts. */
function scheduleText(items: ScheduleItem[]) {
  const out: string[] = [];
  let day = "";
  for (const s of items) {
    const heading = [s.dayKm, s.dayEn].filter(Boolean).join(" | ");
    if (heading && heading !== day) out.push(`# ${heading}`);
    day = heading;
    out.push([s.time, s.titleKm, s.titleEn].filter(Boolean).join(" | "));
  }
  return out.join("\n");
}

/** Create and edit form for an event. Dates are entered in Phnom Penh time. */
export function EventForm({
  action,
  t,
  status,
  templates,
  event,
  dateTime,
  submitLabel,
  paidTemplateLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  t: Messages["eventForm"];
  status?: Messages["status"];
  templates: TemplateOption[];
  event?: HostEvent;
  dateTime?: { date: string; time: string };
  submitLabel: string;
  /** Set when the event's plan has only the traditional template: the others are shown, disabled. */
  paidTemplateLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const v = state?.values;
  const e = state?.errors;
  const value = (key: keyof HostEvent & string) => v?.[key] ?? ((event?.[key] as string | null | undefined) ?? "");
  const schedule = v?.schedule ?? (event ? scheduleText(event.schedule) : "");
  const inv = event?.invitation;
  const invValue = (key: InvitationTextKey) => v?.[`inv.${key}`] ?? (inv?.[key] == null ? "" : String(inv[key]));
  const invField = (key: InvitationTextKey, label: string, hint?: string) => (
    <Field label={label} name={`inv.${key}`} defaultValue={invValue(key)} hint={hint} />
  );
  const invText = (key: InvitationTextKey, label: string, rows = 3) => (
    <TextArea label={label} name={`inv.${key}`} defaultValue={invValue(key)} rows={rows} />
  );
  const story =
    v?.["inv.story"] ??
    (inv?.story ?? [])
      .map((c) => [c.year, c.titleKm, c.titleEn ?? "", c.textKm ?? "", c.textEn ?? "", c.photo ?? ""].join(" | ").replace(/( \| )+$/, ""))
      .join("\n");
  const phones = v?.["inv.phones"] ?? (inv?.phones ?? []).join("\n");

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Select label={t.type} name="type" defaultValue={v?.type ?? event?.type ?? "WEDDING"}>
        <option value="WEDDING">{t.types.WEDDING}</option>
        <option value="TICKETED">{t.types.TICKETED}</option>
      </Select>
      <Field label={t.titleKm} name="titleKm" defaultValue={value("titleKm")} errors={e?.titleKm} required />
      <Field label={t.titleEn} name="titleEn" defaultValue={value("titleEn")} errors={e?.titleEn} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.groomNameKm} name="groomNameKm" defaultValue={value("groomNameKm")} errors={e?.groomNameKm} />
        <Field label={t.groomNameEn} name="groomNameEn" defaultValue={value("groomNameEn")} errors={e?.groomNameEn} />
        <Field label={t.brideNameKm} name="brideNameKm" defaultValue={value("brideNameKm")} errors={e?.brideNameKm} />
        <Field label={t.brideNameEn} name="brideNameEn" defaultValue={value("brideNameEn")} errors={e?.brideNameEn} />
        <Field label={t.date} name="date" type="date" defaultValue={v?.date ?? dateTime?.date} errors={e?.date} required />
        <Field label={t.time} name="time" type="time" defaultValue={v?.time ?? dateTime?.time ?? "07:00"} />
        <Field label={t.venueKm} name="venueKm" defaultValue={value("venueKm")} errors={e?.venueKm} />
        <Field label={t.venueEn} name="venueEn" defaultValue={value("venueEn")} errors={e?.venueEn} />
      </div>
      <Field label={t.mapUrl} name="mapUrl" type="url" inputMode="url" defaultValue={value("mapUrl")} errors={e?.mapUrl} />
      <TextArea label={t.schedule} name="schedule" hint={t.scheduleHint} defaultValue={schedule} errors={e?.schedule} rows={8} />
      <details className="rounded-xl border border-line p-3" open={Boolean(e?.invitation)}>
        <summary className="cursor-pointer text-sm font-medium">{t.invitationSection}</summary>
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm text-muted">{t.invitationHint}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {invField("groomParentsKm", t.groomParentsKm, t.parentsHint)}
            {invField("groomParentsEn", t.groomParentsEn)}
            {invField("brideParentsKm", t.brideParentsKm)}
            {invField("brideParentsEn", t.brideParentsEn)}
          </div>
          {invText("inviteKm", t.inviteKm)}
          {invText("inviteEn", t.inviteEn)}
          {invText("welcomeKm", t.welcomeKm)}
          {invText("welcomeEn", t.welcomeEn)}
          <div className="grid gap-3 sm:grid-cols-2">
            {invText("groomBioKm", t.groomBioKm, 2)}
            {invText("groomBioEn", t.groomBioEn, 2)}
            {invText("brideBioKm", t.brideBioKm, 2)}
            {invText("brideBioEn", t.brideBioEn, 2)}
            {invField("groomPhoto", t.groomPhoto, t.photoNumberHint)}
            {invField("bridePhoto", t.bridePhoto, t.photoNumberHint)}
          </div>
          {invText("storyIntroKm", t.storyIntroKm, 2)}
          {invText("storyIntroEn", t.storyIntroEn, 2)}
          <TextArea label={t.story} name="inv.story" hint={t.storyHint} defaultValue={story} rows={5} />
          {invText("loveNoteKm", t.loveNoteKm, 2)}
          {invText("loveNoteEn", t.loveNoteEn, 2)}
          {invText("apologyKm", t.apologyKm)}
          {invText("apologyEn", t.apologyEn)}
          {invText("thanksKm", t.thanksKm)}
          {invText("thanksEn", t.thanksEn)}
          <TextArea label={t.phones} name="inv.phones" hint={t.phonesHint} defaultValue={phones} rows={2} />
          {invField("videoUrl", t.videoUrl)}
          <Errors errors={e?.invitation} />
        </div>
      </details>
      <details className="rounded-xl border border-line p-3" open={(v?.type ?? event?.type) === "TICKETED"}>
        <summary className="cursor-pointer text-sm font-medium">{t.types.TICKETED}</summary>
        <div className="mt-3 flex flex-col gap-3">
          <Field label={t.slug} name="slug" hint={t.slugHint} defaultValue={value("slug")} errors={e?.slug} />
          <TextArea label={t.descriptionKm} name="descriptionKm" defaultValue={value("descriptionKm")} errors={e?.descriptionKm} />
          <TextArea label={t.descriptionEn} name="descriptionEn" defaultValue={value("descriptionEn")} errors={e?.descriptionEn} />
        </div>
      </details>
      <Field label={t.khqrAccountName} name="khqrAccountName" defaultValue={value("khqrAccountName")} errors={e?.khqrAccountName} />
      <TemplatePicker label={t.template} templates={templates} defaultValue={value("templateId")} errors={e?.templateId} paidLabel={paidTemplateLabel} />
      {status && event && (
        <Select label={t.status} name="status" defaultValue={v?.status ?? event.status}>
          {(["DRAFT", "PUBLISHED", "ARCHIVED"] as const).map((s) => (
            <option key={s} value={s}>
              {status[s]}
            </option>
          ))}
        </Select>
      )}
      <Message text={state?.message} />
      <button className={buttonClass} disabled={pending}>
        {submitLabel}
      </button>
    </form>
  );
}
