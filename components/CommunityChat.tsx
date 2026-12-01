"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import type { CommunityMessage, Room } from "@/lib/community";
import { STICKERS, stickerUrl } from "@/lib/stickers";

const POLL_MS = 5000;
const CHAT_MEDIA_MAX_BYTES = 4 * 1024 * 1024;

function formatTime(iso: string): string {
  const date = new Date(iso);
  const today = new Date().toDateString() === date.toDateString();
  return today
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function CommunityChat({
  rooms,
  initialRoom,
  me,
}: {
  rooms: Room[];
  initialRoom: string;
  me: { name: string; avatar_url: string | null };
}) {
  const [room, setRoom] = useState(initialRoom);
  const [messages, setMessages] = useState<CommunityMessage[] | null>(null);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [stickersOpen, setStickersOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const lastId = messages?.at(-1)?.id;

  const load = useCallback(async (target: string) => {
    const res = await fetch(`/api/community/messages?room=${encodeURIComponent(target)}`, { cache: "no-store" });
    const data = (await res.json().catch(() => ({}))) as { messages?: CommunityMessage[]; error?: string };
    if (!res.ok) throw new Error(data.error || "Could not load messages");
    return data.messages || [];
  }, []);

  // Load the room, then poll while the tab is visible.
  useEffect(() => {
    let cancelled = false;
    setMessages(null);
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      load(room)
        .then((next) => {
          if (!cancelled) setMessages(next);
        })
        .catch((err) => {
          if (!cancelled) setError(err instanceof Error ? err.message : String(err));
        });
    };
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [room, load]);

  // Stick to the newest message when one arrives.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [lastId]);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function switchRoom(id: string) {
    if (id === room) return;
    setRoom(id);
    setError(null);
    const url = new URL(window.location.href);
    url.searchParams.set("room", id);
    window.history.replaceState(null, "", url);
  }

  async function send(sticker: string | null) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      let init: RequestInit;
      if (file && !sticker) {
        const form = new FormData();
        form.append("room", room);
        form.append("body", body);
        form.append("file", file);
        init = { method: "POST", body: form };
      } else {
        init = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sticker ? { room, sticker } : { room, body }),
        };
      }
      const res = await fetch("/api/community/messages", init);
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not send");
      if (sticker) setStickersOpen(false);
      else {
        setBody("");
        setFile(null);
      }
      setMessages(await load(room));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    const res = await fetch(`/api/community/messages/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "Could not delete");
      return;
    }
    setMessages((current) => current?.filter((m) => m.id !== id) ?? null);
  }

  function attach(next: File | undefined) {
    if (!next) return;
    if (next.size > CHAT_MEDIA_MAX_BYTES) {
      setError("GIFs and images are limited to 4 MB.");
      return;
    }
    setFile(next);
  }

  const current = rooms.find((r) => r.id === room);

  return (
    <div className="community">
      <nav className="room-list" aria-label="Rooms">
        {rooms.map((r) => (
          <button
            key={r.id}
            type="button"
            className={r.id === room ? "room active" : "room"}
            aria-current={r.id === room ? "true" : undefined}
            onClick={() => switchRoom(r.id)}
          >
            {r.cover_url ? <img className="room-cover" src={r.cover_url} alt="" /> : <span className="room-cover room-cover-fallback">#</span>}
            <span>{r.title}</span>
          </button>
        ))}
      </nav>

      <section className="panel chat">
        <h2>{current?.title ?? "Lounge"}</h2>
        <div className="chat-log" ref={logRef} aria-live="polite">
          {messages === null ? (
            <p className="muted">Loading...</p>
          ) : messages.length === 0 ? (
            <p className="muted">No messages yet. Say hi, or drop a sticker.</p>
          ) : (
            messages.map((m) => (
              <article className="chat-msg" key={m.id}>
                <Avatar name={m.author.name} url={m.author.avatar_url} />
                <div className="chat-content">
                  <div className="chat-meta">
                    <span className="chat-who">{m.author.name}</span>
                    <span className="muted">{formatTime(m.created_at)}</span>
                    {m.can_delete ? (
                      <button type="button" className="link-btn" onClick={() => remove(m.id)} aria-label="Delete message">
                        Delete
                      </button>
                    ) : null}
                  </div>
                  {m.body ? <p className="chat-body">{m.body}</p> : null}
                  {m.sticker_url ? <img className="chat-sticker" src={m.sticker_url} alt="sticker" /> : null}
                  {m.media_url ? <img className="chat-media" src={m.media_url} alt="shared image" loading="lazy" /> : null}
                </div>
              </article>
            ))
          )}
        </div>

        {stickersOpen ? (
          <div className="sticker-tray" role="listbox" aria-label="Stickers">
            {STICKERS.map((s) => (
              <button key={s.id} type="button" title={s.label} disabled={busy} onClick={() => send(s.id)}>
                <img src={stickerUrl(s.id)} alt={s.label} />
              </button>
            ))}
          </div>
        ) : null}

        {preview ? (
          <div className="attach-preview">
            <img src={preview} alt="attachment preview" />
            <button type="button" className="secondary" onClick={() => setFile(null)}>
              Remove
            </button>
          </div>
        ) : null}

        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            send(null);
          }}
        >
          <Avatar name={me.name} url={me.avatar_url} />
          <textarea
            value={body}
            maxLength={2000}
            placeholder={`Message ${current?.title ?? "the Lounge"}`}
            aria-label="Message"
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(null);
              }
            }}
          />
          <button type="button" className="secondary" aria-expanded={stickersOpen} onClick={() => setStickersOpen(!stickersOpen)}>
            Stickers
          </button>
          <label className="btn secondary file-btn">
            GIF
            <input
              type="file"
              accept="image/gif,image/png,image/jpeg,image/webp"
              onChange={(e) => {
                attach(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <button type="submit" disabled={busy || (!body.trim() && !file)}>
            {busy ? "Sending..." : "Send"}
          </button>
        </form>
        {error ? <p className="error" role="alert">{error}</p> : null}
      </section>
    </div>
  );
}
