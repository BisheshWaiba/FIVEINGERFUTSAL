import type { Metadata } from "next";
import { OutsideLink } from "@/components/SiteFrame";
import { formatTime, whatsappLink } from "@/lib/booking";
import { contact, facility, siteName } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact | Five Finger Futsal",
  description: "Find Five Finger Futsal: address, map, opening hours and phone number, or book your court on WhatsApp.",
};

const { address, phone, mapEmbed } = contact;
const social = contact.social.filter(({ url }) => url);
const call = phone && `tel:${phone.replace(/[^\d+]/g, "")}`;
const chat = facility.whatsapp && whatsappLink(facility.whatsapp, `Hi ${siteName}, I'd like to book the court.`);
const directions = address && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

export default function ContactPage() {
  const unknown = <dd className="unknown">To be confirmed</dd>;
  return (
    <main className="panel contact">
      <h1 className="headline">
        <span className="line"><span>See you at</span></span>{" "}
        <span className="line lime"><span>kick-off.</span></span>
      </h1>

      <dl className="details rise">
        <div><dt>Address</dt>{address ? <dd>{address}</dd> : unknown}</div>
        <div><dt>Phone</dt>{phone ? <dd><a href={call}>{phone}</a></dd> : unknown}</div>
        <div><dt>Open daily</dt><dd>{formatTime(facility.opens * 60)} to {formatTime(facility.closes * 60)}</dd></div>
        <div>
          <dt>Follow</dt>
          {social.length ? <dd>{social.map(({ name, url }) => <a key={name} href={url} target="_blank" rel="noopener">{name}</a>)}</dd> : unknown}
        </div>
      </dl>

      <div className="map rise rise-2">
        {mapEmbed ? (
          <iframe src={mapEmbed} title={`Map to ${siteName}`} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
        ) : (
          <>
            <svg aria-hidden="true" viewBox="0 0 460 170" preserveAspectRatio="xMidYMid slice" fill="none">
              <path d="M-10 50L470 20M-10 130L470 150M90-10L130 180M320-10L290 180M-10 175L470 60" stroke="#34443a" strokeWidth="8" />
              <path d="M230 112c-20-26-26-34-26-46a26 26 0 0 1 52 0c0 12-6 20-26 46z" fill="var(--lime)" />
              <circle cx="230" cy="66" r="9" fill="var(--bg)" />
            </svg>
            <p>Map coming soon</p>
          </>
        )}
      </div>

      <div className="contact-actions rise rise-3">
        <OutsideLink href={chat} missing="Our WhatsApp number is coming soon." className="button">Book on WhatsApp</OutsideLink>
        <OutsideLink href={call} missing="Our phone number is coming soon." className="button button-outline">Call us</OutsideLink>
        <OutsideLink href={directions} missing="Our address is coming soon." className="button button-outline">Directions</OutsideLink>
      </div>
      {!(address && phone && mapEmbed && facility.whatsapp && social.length) && <p className="small rise rise-3">Preview details, still to be confirmed.</p>}
    </main>
  );
}
