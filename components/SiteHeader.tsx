"use client";

// Sticky header on every page (Jimmy's sketch, 11-30): NEON on the left (the
// brand N mark as shipped + "EON"), profile and settings circles on the right,
// the genre carousel underneath. Hidden on the sign-in page.
import Link from "next/link";
import { usePathname } from "next/navigation";
import GenreCarousel from "@/components/GenreCarousel";
import UserAvatar from "@/components/UserAvatar";

const BARE = ["/login", "/mobile-connect"];

export default function SiteHeader() {
  const path = usePathname() ?? "/";
  if (BARE.some((p) => path.startsWith(p))) return null;
  return (
    <header className="site-header">
      <div className="site-header-row">
        <Link href="/" className="site-brand" aria-label="NEON, home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/n-removebg-preview.png" alt="" className="site-brand-mark" />
          <span className="site-brand-eon">EON</span>
        </Link>
        <span className="site-header-spacer" />
        <Link href="/profile" className="site-circle site-circle-profile" aria-label="Profile">
          <UserAvatar size={32} className="site-circle-profile" />
        </Link>
        <Link href="/settings" className="site-circle" aria-label="Settings">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </Link>
      </div>
      <GenreCarousel />
    </header>
  );
}
