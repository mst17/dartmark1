import Image from "next/image";
import Link from "next/link";
import { siteBranding } from "@/lib/site-branding";

export default function Header() {
  const hasBranding = Boolean(siteBranding.title || siteBranding.logoSrc);
  const branding = (
    <>
      {siteBranding.logoSrc && (
        <span className="logo-slot">
          <Image
            className="logo-image"
            src={siteBranding.logoSrc}
            alt={siteBranding.logoAlt}
            width={64}
            height={64}
            unoptimized
          />
        </span>
      )}
      <span className="brand-title">{siteBranding.title}</span>
    </>
  );

  return (
    <header className="site-header">
      <div className="site-header-inner page-shell">
        {hasBranding ? (
          <Link
            href="/"
            className="brand-link"
            aria-label={siteBranding.title || "Înapoi la catalog"}
          >
            {branding}
          </Link>
        ) : (
          <div className="brand-link" aria-hidden="true">
            {branding}
          </div>
        )}
        <p className="reservation-information">
          Pentru rezervări: <a href={`mailto:${siteBranding.reservationEmail}`}>{siteBranding.reservationEmail}</a>
        </p>
      </div>
    </header>
  );
}
