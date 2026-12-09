"use client";

import { useEffect, useState } from "react";

export default function UserAvatar({ size = 32, className }: { size?: number; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [initials, setInitials] = useState("N");

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/session")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive) return;
        const img = data?.user?.image;
        if (typeof img === "string" && img) setUrl(img);
        const name = data?.user?.name;
        if (typeof name === "string" && name) {
          setInitials(name.charAt(0).toUpperCase());
        }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        className={className}
        referrerPolicy="no-referrer"
        style={{ borderRadius: "50%", objectFit: "cover" }}
        onError={() => setUrl(null)}
      />
    );
  }

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "50%",
        fontSize: size * 0.45,
        fontWeight: 700,
      }}
    >
      {initials}
    </span>
  );
}
