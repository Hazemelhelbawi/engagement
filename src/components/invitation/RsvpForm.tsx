"use client";

import { FormEvent, useEffect, useState } from "react";
import { eventConfig } from "@/config/event";
import { formatDisplayName } from "@/lib/instagram";
import { messageFor } from "@/lib/messages";
import { formatWhatsappDisplay } from "@/lib/whatsapp";
import type { RsvpRecord } from "@/types/rsvp";

const SUCCESS_KEY = "mg-engagement-rsvp-v1";
const IDEMPOTENCY_KEY = "mg-engagement-idempotency-v1";

function readStoredReply(): RsvpRecord | null {
  try {
    const raw = sessionStorage.getItem(SUCCESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RsvpRecord>;
    if (typeof parsed.primaryWhatsapp !== "string" || typeof parsed.totalAttendees !== "number") return null;
    return parsed as RsvpRecord;
  } catch {
    return null;
  }
}

function ensureIdempotencyKey() {
  const existing = sessionStorage.getItem(IDEMPOTENCY_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  sessionStorage.setItem(IDEMPOTENCY_KEY, created);
  return created;
}

export function RsvpForm({ dateFull }: { dateFull: string }) {
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<RsvpRecord | null>(null);
  const [primaryName, setPrimaryName] = useState("");
  const [primaryWhatsapp, setPrimaryWhatsapp] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestWhatsapp, setGuestWhatsapp] = useState("");
  const [partySize, setPartySize] = useState<"1" | "2" | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSaved(readStoredReply());
    setReady(true);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");

    if (partySize === null) {
      setError("اختر فرد واحد أو فردين.");
      return;
    }

    setSubmitting(true);
    try {
      const hasPlusOne = partySize === "2";
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: ensureIdempotencyKey(),
          primaryName,
          primaryWhatsapp,
          hasPlusOne,
          guestName: hasPlusOne ? guestName.trim() : null,
          guestWhatsapp: hasPlusOne ? guestWhatsapp.trim() : null,
        }),
      });
      const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string; submission?: RsvpRecord } | null;

      if (!response.ok || !body?.ok || !body.submission) {
        setError(messageFor(body?.error, "We couldn't save your reply. Please try again."));
        setSubmitting(false);
        return;
      }

      sessionStorage.setItem(SUCCESS_KEY, JSON.stringify(body.submission));
      setSaved(body.submission);
      setSubmitting(false);
    } catch {
      setError("We couldn't reach the guest list. Please try again in a moment.");
      setSubmitting(false);
    }
  }

  if (!ready) {
    return <div className="form-wait" aria-hidden="true" />;
  }

  if (saved) {
    return (
      <div className="success-card" role="status">
        <p className="eyebrow">Attendance confirmed</p>
        <h3>We will be saving {saved.totalAttendees === 1 ? "your place" : "your places"}.</h3>
        <p className="success-name">{formatDisplayName(saved.primaryName)}</p>
        <p className="success-handle">{formatWhatsappDisplay(saved.primaryWhatsapp)}</p>
        {saved.primaryWhatsappUrl ? (
          <p className="success-link">
            <a href={saved.primaryWhatsappUrl} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          </p>
        ) : null}
        {saved.hasPlusOne && saved.guestWhatsapp ? (
          <>
            <p className="success-guest">with {formatDisplayName(saved.guestName)}</p>
            <p className="success-handle">{formatWhatsappDisplay(saved.guestWhatsapp)}</p>
            {saved.guestWhatsappUrl ? (
              <p className="success-link">
                <a href={saved.guestWhatsappUrl} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </p>
            ) : null}
          </>
        ) : (
          <p className="success-guest">{saved.totalAttendees === 1 ? "فرد واحد" : "فردين"}</p>
        )}
        <p className="success-count">
          {saved.totalAttendees} {saved.totalAttendees === 1 ? "person" : "people"} from this reply
        </p>
        <p className="success-when">
          {dateFull}
          <br />
          {eventConfig.locationNote}
        </p>
      </div>
    );
  }

  const seats = partySize === "2" ? 2 : partySize === "1" ? 1 : null;

  return (
    <form className="rsvp-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="primary-name">الاسم / Full name</label>
        <input
          id="primary-name"
          name="primaryName"
          placeholder="Full name"
          autoComplete="name"
          maxLength={80}
          value={primaryName}
          onChange={(event) => setPrimaryName(event.target.value)}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="primary-whatsapp">رقم الواتساب / WhatsApp number</label>
        <input
          id="primary-whatsapp"
          name="primaryWhatsapp"
          type="tel"
          inputMode="tel"
          placeholder="+971501234567"
          autoComplete="tel"
          maxLength={20}
          value={primaryWhatsapp}
          onChange={(event) => setPrimaryWhatsapp(event.target.value)}
          aria-invalid={Boolean(error) && !primaryWhatsapp.trim()}
          required
        />
        <p className="field-hint">Include country code (for example +971 for UAE).</p>
      </div>

      <fieldset className="plus-one">
        <legend>فرد واحد أو فردين؟</legend>
        <div className="choices">
          <label className={partySize === "1" ? "choice is-selected" : "choice"}>
            <input
              type="radio"
              name="partySize"
              value="1"
              checked={partySize === "1"}
              onChange={() => setPartySize("1")}
            />
            فرد واحد
          </label>
          <label className={partySize === "2" ? "choice is-selected" : "choice"}>
            <input
              type="radio"
              name="partySize"
              value="2"
              checked={partySize === "2"}
              onChange={() => setPartySize("2")}
            />
            فردين
          </label>
        </div>
      </fieldset>

      {partySize === "2" ? (
        <div className="guest-fields">
          <p className="field-hint plus-one-note">Second guest — name and WhatsApp are required.</p>
          <div className="field guest-field">
            <label htmlFor="guest-name">الاسم / Full name (guest)</label>
            <input
              id="guest-name"
              name="guestName"
              placeholder="Guest full name"
              autoComplete="name"
              maxLength={80}
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
              required
            />
          </div>
          <div className="field guest-field">
            <label htmlFor="guest-whatsapp">رقم الواتساب / WhatsApp (guest)</label>
            <input
              id="guest-whatsapp"
              name="guestWhatsapp"
              type="tel"
              inputMode="tel"
              placeholder="+971501234567"
              autoComplete="tel"
              maxLength={20}
              value={guestWhatsapp}
              onChange={(event) => setGuestWhatsapp(event.target.value)}
              required
            />
          </div>
        </div>
      ) : null}

      {seats ? (
        <p className="seat-note" aria-live="polite">
          You are confirming {seats} {seats === 1 ? "person" : "people"}.
        </p>
      ) : null}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button type="submit" className="confirm-button" disabled={submitting}>
        {submitting ? "Confirming…" : "Confirm Attendance"}
      </button>
    </form>
  );
}