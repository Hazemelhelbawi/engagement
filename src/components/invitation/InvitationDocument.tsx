import type { RefObject } from "react";
import Image from "next/image";
import { eventConfig } from "@/config/event";
import { SparkRule } from "@/components/invitation/Botanicals";
import { CoupleNamesTitle } from "@/components/invitation/CoupleName";
import { EventCountdown } from "@/components/invitation/EventCountdown";
import { RsvpForm } from "@/components/invitation/RsvpForm";
import { ScrollReveal } from "@/components/invitation/ScrollReveal";

type InvitationDocumentProps = {
  timeLabel: string;
  dateFull: string;
  dateShort: string;
  weekday: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
};

export function InvitationDocument({
  timeLabel,
  dateFull,
  dateShort,
  weekday,
  headingRef,
}: InvitationDocumentProps) {
  return (
    <article className="invitation invitation-scroll">
      <ScrollReveal className="panel message announcement" delayMs={60}>
        <p className="announce-lead">{eventConfig.announcement.lead}</p>
        <h1 ref={headingRef} tabIndex={-1} className="announcement-names">
          <CoupleNamesTitle layout="stack" />
        </h1>
        {eventConfig.announcement.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </ScrollReveal>

      {eventConfig.invitationArtSrc ? (
        <ScrollReveal className="invitation-art" delayMs={80}>
          <figure aria-label="Invitation artwork">
            <Image
              src={eventConfig.invitationArtSrc}
              alt={`${eventConfig.couple.first} and ${eventConfig.couple.second}`}
              width={612}
              height={437}
            />
          </figure>
        </ScrollReveal>
      ) : null}

      <ScrollReveal className="panel details" delayMs={40}>
        <section aria-labelledby="celebration-heading">
          <h2 id="celebration-heading" className="eyebrow">
            The Celebration
          </h2>
          <dl>
            <div>
              <dt>Date</dt>
              <dd>
                <span className="weekday">{weekday}</span>
                {dateShort}
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{eventConfig.locationNote}</dd>
            </div>
          </dl>
        </section>
      </ScrollReveal>

      <ScrollReveal delayMs={50}>
        <EventCountdown
          timeLabel={timeLabel}
          dateFull={dateFull}
          dateShort={dateShort}
          weekday={weekday}
        />
      </ScrollReveal>

      <ScrollReveal className="panel charge">
        <section aria-label="Set menu">
          <p className="charge-line">{eventConfig.setMenuLabel}</p>
        </section>
      </ScrollReveal>

      <ScrollReveal className="panel rsvp" delayMs={60}>
        <section aria-labelledby="rsvp-heading">
          <h2 id="rsvp-heading">Kindly Reply</h2>
          <p className="rsvp-intro">
            Share your name and WhatsApp number. Choose one guest or two — if you select two, both names and numbers are required.
          </p>
          <RsvpForm dateFull={dateFull} />
        </section>
      </ScrollReveal>

      <ScrollReveal className="colophon" delayMs={80}>
        <footer>
          <SparkRule />
          <p className="closing-line">{eventConfig.closing.line}</p>
          <p className="closing-signoff">{eventConfig.closing.signoff}</p>
          <p className="closing-name">
            <CoupleNamesTitle layout="inline" />
          </p>
        </footer>
      </ScrollReveal>
    </article>
  );
}