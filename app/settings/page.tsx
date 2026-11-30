import Link from "next/link";
import SettingsForm from "@/components/SettingsForm";
import LimitsPanel from "@/components/LimitsPanel";
import VoiceSettingsPanel from "@/components/VoiceSettingsPanel";
import DevicesPanel from "@/components/DevicesPanel";
import TokenAdmin from "@/components/TokenAdmin";
import DeleteAccountPanel from "@/components/DeleteAccountPanel";
import AppearanceSettings from "@/components/AppearanceSettings";
import BottomNav from "@/components/BottomNav";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

import "../neon-home.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?next=/settings");
  const isOwner = (session.user as { role?: string } | undefined)?.role === "owner";
  const name = session.user.name ?? session.user.email ?? "NEON Listener";
  const plan = "Free plan";

  return (
    <div className="app-shell">
      <header className="settings-header">
        <Link href="/" className="settings-back" aria-label="Back">←</Link>
        <h1 className="settings-title">Settings</h1>
      </header>

      <main className="settings-body">
        {/* Profile row */}
        <div className="settings-profile">
          <div className="settings-avatar">N</div>
          <div>
            <p className="settings-name">{name}</p>
            <p className="muted">{plan} · Your agent is offstage</p>
          </div>
        </div>

        <AppearanceSettings />

        <section className="settings-section">
          <h3 className="appearance-heading">Listening</h3>
          <div className="settings-row">
            <div>
              <span className="settings-row-label">Playback</span>
              <span className="muted"> Streaming quality · Crossfade</span>
            </div>
            <span className="muted">Auto →</span>
          </div>
        </section>

        <DevicesPanel />
        <DeleteAccountPanel />
        {isOwner ? <SettingsForm /> : null}
        {isOwner ? <VoiceSettingsPanel /> : null}
        {isOwner ? <LimitsPanel /> : null}
        {isOwner ? <TokenAdmin /> : null}
      </main>

      <BottomNav />
    </div>
  );
}
