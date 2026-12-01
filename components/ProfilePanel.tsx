"use client";

import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";

type Profile = { display_name: string; custom_display_name: string | null; avatar_url: string | null };

const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export default function ProfilePanel() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function send(url: string, init?: RequestInit) {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(url, init);
      const data = (await res.json().catch(() => ({}))) as { profile?: Profile; error?: string };
      if (!res.ok || !data.profile) throw new Error(data.error || "Request failed");
      setProfile(data.profile);
      setName(data.profile.custom_display_name ?? "");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    send("/api/profile");
  }, []);

  async function saveName() {
    const ok = await send("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ display_name: name }),
    });
    setSaved(ok);
  }

  async function uploadAvatar(file: File | undefined) {
    if (!file) return;
    if (file.size > AVATAR_MAX_BYTES) {
      setError("Profile pictures are limited to 2 MB.");
      return;
    }
    const form = new FormData();
    form.append("file", file);
    await send("/api/profile/avatar", { method: "POST", body: form });
  }

  return (
    <section className="panel">
      <h2>Community profile</h2>
      <p className="muted">How you appear in the community chat. Animated GIFs work as profile pictures.</p>
      <div className="profile-row">
        <Avatar name={profile?.display_name ?? "?"} url={profile?.avatar_url ?? null} size={72} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <label className="btn secondary file-btn">
            {profile?.avatar_url ? "Change picture" : "Upload picture"}
            <input
              type="file"
              accept="image/gif,image/png,image/jpeg,image/webp"
              disabled={busy || !profile}
              onChange={(e) => {
                uploadAvatar(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {profile?.avatar_url ? (
            <button className="secondary" type="button" disabled={busy} onClick={() => send("/api/profile/avatar", { method: "DELETE" })}>
              Remove
            </button>
          ) : null}
        </div>
      </div>
      <label htmlFor="display-name">Display name</label>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          id="display-name"
          value={name}
          maxLength={40}
          placeholder={profile?.display_name ?? ""}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="button" disabled={busy || !profile} onClick={saveName}>
          Save
        </button>
      </div>
      {saved ? <p className="muted">Saved.</p> : null}
      {error ? <p className="error" role="alert">{error}</p> : null}
    </section>
  );
}
