"use client";

import TrickyWordsFinder from "@/components/TrickyWordsFinder";
import { formatTrickyWords, parseTrickyWords } from "@/lib/pronounce";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CADENCES, CADENCE_LABELS, DAY_SHORT } from "@/lib/cadence";
import { TIMEZONE_OPTIONS, HOST_PRESETS, VOICE_CATALOG } from "@/lib/voices";
import {
  BODY_TEMPLATE,
  emptyShowSpec,
  parseShowMd,
  toShowMd,
  validateShowSpec,
  type ShowSpec,
} from "@/lib/show-spec";
import {
  EMPTY_ANSWERS,
  TONE_IDEAS,
  cleanImageUrl,
  composeBody,
  joinBrief,
  splitBrief,
  taglineFrom,
  type BriefLayout,
  type GuidedAnswers,
} from "@/lib/show-wizard";
import { SHOW_GENRES } from "@/components/GenreCarousel";

const DRAFT_KEY = "neon:new-show-draft";
const LENGTHS = [3, 5, 10, 15, 20, 30, 45, 60];

const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const freshSpec = (): ShowSpec => ({ ...emptyShowSpec(), cadence: "daily", timezone: localZone() });

function friendly(err: string): string {
  if (err === "title is required") return "Give your show a name.";
  if (err.startsWith("timezone")) return "Pick a time zone like America/Detroit (under More options).";
  if (err.startsWith("schedule_time")) return "Pick a time for new episodes.";
  if (err.startsWith("target_minutes")) return "Pick how long each episode should be.";
  return err;
}

// New show in plain questions, in the order people think about a show. The
// answers become the show brief; "More options" holds everything else,
// including the full brief and the show file (.md) import/export.
// With editShowId the same form edits an existing show: it opens filled in
// with the show's current answers and saves over it (the show page's "Edit
// show" and "Edit schedule" buttons). Saving never touches episodes.
export default function ShowSpecForm({ editShowId }: { editShowId?: string } = {}) {
  const editing = Boolean(editShowId);
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [spec, setSpec] = useState<ShowSpec>(freshSpec);
  const [answers, setAnswers] = useState<GuidedAnswers>(EMPTY_ANSWERS);
  // null = the brief comes from the answers; a string = edited by hand or imported.
  const [rawBody, setRawBody] = useState<string | null>(null);
  // Editing: where each answer sits in the show's existing brief, so the
  // sections the questions don't cover are kept as they were.
  const [layout, setLayout] = useState<BriefLayout | null>(null);
  const [pronText, setPronText] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // Keep what's typed: restore an unsaved draft, save as you go, and warn
  // before leaving the page with unsaved work.
  const [dirty, setDirty] = useState(false);
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (editShowId) {
      fetch(`/api/shows/${editShowId}/spec?format=json`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("We couldn't load this show. Check your connection and refresh the page."))))
        .then((data: { spec: ShowSpec }) => fill(data.spec))
        .catch((err) => setErrors([err instanceof Error ? err.message : String(err)]));
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (saved?.spec && typeof saved.spec === "object") {
        setSpec((s) => ({ ...s, ...saved.spec }));
        if (saved.answers && typeof saved.answers === "object") setAnswers({ ...EMPTY_ANSWERS, ...saved.answers });
        setRawBody(typeof saved.rawBody === "string" ? saved.rawBody : null);
        setPronText(typeof saved.pronText === "string" ? saved.pronText : "");
        setDirty(true);
        setNotice("We kept what you typed last time.");
      }
    } catch {
      // A broken draft is ignored.
    }
  }, []);
  useEffect(() => {
    if (!dirty || editing) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ spec, answers, rawBody, pronText }));
    } catch {
      // Storage full or blocked: the leave warning still protects the draft.
    }
  }, [dirty, spec, answers, rawBody, pronText]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function startOver() {
    localStorage.removeItem(DRAFT_KEY);
    setDirty(false);
    setSpec(freshSpec());
    setAnswers(EMPTY_ANSWERS);
    setRawBody(null);
    setPronText("");
    setErrors([]);
    setNotice(null);
  }

  const set = <K extends keyof ShowSpec>(key: K, value: ShowSpec[K]) => {
    setDirty(true);
    setSpec((s) => ({ ...s, [key]: value }));
  };
  const answer = (key: keyof GuidedAnswers, value: string) => {
    setDirty(true);
    setAnswers((a) => ({ ...a, [key]: value }));
  };
  const host = (i: number) => spec.hosts[i] ?? { name: "", voice: "" };
  function setHost(i: number, field: "name" | "voice", value: string) {
    setDirty(true);
    setSpec((s) => {
      const hosts = [0, 1].map((j) => ({ ...(s.hosts[j] ?? { name: "", voice: "" }) }));
      hosts[i][field] = value;
      return { ...s, hosts: hosts.filter((h) => h.name || h.voice) };
    });
  }

  const body = rawBody ?? (layout ? joinBrief(layout, answers) : composeBody(answers));

  // "word = how to say it" per line (lib/pronounce parseTrickyWords).
  function currentSpec(): ShowSpec {
    const pronunciations = parseTrickyWords(pronText);
    return {
      ...spec,
      title: spec.title.trim(),
      tagline: spec.tagline.trim() || taglineFrom(answers.about),
      image_url: cleanImageUrl(spec.image_url),
      body,
      pronunciations,
    };
  }

  // Open a saved show (or a show file) with every answer in its own box.
  // Only text before the first heading can't go in a box; then the full
  // brief under More options is used as is.
  function fill(parsed: ShowSpec) {
    setSpec(parsed);
    const split = splitBrief(parsed.body);
    if (split.layout.preamble) {
      setAnswers(EMPTY_ANSWERS);
      setLayout(null);
      setRawBody(parsed.body);
      setMoreOpen(true);
    } else {
      setAnswers(split.answers);
      setLayout(split.layout);
      setRawBody(null);
    }
    setPronText(formatTrickyWords(parsed.pronunciations));
  }

  async function importFile(file: File) {
    setNotice(null);
    const { spec: parsed, errors: errs } = parseShowMd(await file.text());
    setDirty(true);
    fill(parsed);
    setErrors(errs.map(friendly));
    if (!errs.length) setNotice(`Filled in from ${file.name}. Check it over, then press ${editing ? "Save changes" : "Create show"}.`);
  }

  function download() {
    const blob = new Blob([toShowMd(currentSpec())], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(spec.title || "show").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "show"}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const s = currentSpec();
    const errs = validateShowSpec(s);
    setErrors(errs.map(friendly));
    setNotice(null);
    if (errs.length) return;
    setBusy(true);
    try {
      const res = await fetch(editShowId ? `/api/shows/${editShowId}/spec` : "/api/shows/spec", {
        method: editShowId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec: s }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data.errors || [data.error || (editShowId ? "Couldn't save the changes" : "Couldn't create the show")]).join("\n"));
      if (!editShowId) localStorage.removeItem(DRAFT_KEY);
      setDirty(false);
      router.push(editShowId ? `/shows/${editShowId}?saved=1` : `/shows/${data.show.id}`);
      router.refresh();
    } catch (err) {
      setErrors((err instanceof Error ? err.message : String(err)).split("\n").map(friendly));
    } finally {
      setBusy(false);
    }
  }

  const lengths = LENGTHS.includes(spec.target_minutes) ? LENGTHS : [...LENGTHS, spec.target_minutes].sort((a, b) => a - b);

  return (
    <div className="panel">
      <h2>{editing ? "Edit your show" : "Start a new show"}</h2>
      {editing ? (
        <div className="notice-safe" role="note">
          <strong>Your episodes are safe.</strong> This is not starting over. Your answers are already filled in.
          Change only what you want, then press Save changes. Nothing here deletes episodes. Changes only shape
          new episodes.
        </div>
      ) : (
        <p className="muted">Answer a few questions. You can change any of it later.</p>
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".md,text/markdown,text/plain"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void importFile(file);
          e.target.value = "";
        }}
      />
      <form onSubmit={submit}>
        <label htmlFor="spec-title">1. What&apos;s your show called?</label>
        <input
          id="spec-title"
          value={spec.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="e.g. Diamond Hands"
          required
        />

        <label htmlFor="spec-about">2. What&apos;s it about?</label>
        <textarea
          id="spec-about"
          rows={4}
          value={answers.about}
          onChange={(e) => answer("about", e.target.value)}
          disabled={rawBody !== null}
          placeholder="e.g. A daily rundown of what moved the stock market, plus the meme-stock rumors everyone's talking about."
        />
        <p className="muted" style={{ marginTop: 4 }}>
          {rawBody !== null
            ? "You're using the full show brief under More options."
            : "A sentence or two is enough. More detail makes better episodes."}
        </p>

        <label htmlFor="spec-category">Category</label>
        <select
          id="spec-category"
          value={spec.category}
          onChange={(e) => set("category", e.target.value)}
        >
          <option value="">Pick a category (optional)</option>
          {SHOW_GENRES.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>

        <label htmlFor="spec-audience">3. Who&apos;s it for?</label>
        <textarea
          id="spec-audience"
          rows={2}
          value={answers.audience}
          onChange={(e) => answer("audience", e.target.value)}
          disabled={rawBody !== null}
          placeholder="e.g. Casual investors who don't watch the market all day"
        />

        <label htmlFor="spec-tone">4. How should it sound?</label>
        <textarea
          id="spec-tone"
          rows={2}
          value={answers.tone}
          onChange={(e) => answer("tone", e.target.value)}
          disabled={rawBody !== null}
          placeholder="e.g. Casual and funny, like two friends talking"
        />
        {rawBody === null ? (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
            {TONE_IDEAS.map((idea) => (
              <button key={idea} type="button" className="secondary" onClick={() => answer("tone", idea)}>
                {idea}
              </button>
            ))}
          </div>
        ) : null}

        <label htmlFor="spec-important">What is the most important part of this podcast to you? (optional)</label>
        <textarea
          id="spec-important"
          rows={2}
          value={answers.important ?? ""}
          onChange={(e) => answer("important", e.target.value)}
          disabled={rawBody !== null}
          placeholder="e.g. Never take a side. Every listener should feel they got it straight."
        />

        <label htmlFor="spec-lookup">What should we look up before each episode? (optional)</label>
        <textarea
          id="spec-lookup"
          rows={3}
          value={answers.lookup ?? ""}
          onChange={(e) => answer("lookup", e.target.value)}
          disabled={rawBody !== null}
          placeholder={"e.g. This week's Commanders news, injuries and Sunday's game time.\nSites: commanders.com, espn.com"}
        />
        <p className="muted" style={{ marginTop: 4 }}>
          Leave it blank if your own files are enough. Each look-up costs about a cent. Add a &quot;Sites:&quot; line to only use the sites you trust.
        </p>

        <div id="schedule" style={{ scrollMarginTop: 16 }}>
        {editing ? <h3 style={{ marginTop: 20 }}>Schedule</h3> : null}
        <div className="row schedule-row">
          <div>
            <label htmlFor="spec-cadence">5. How often?</label>
            <select
              id="spec-cadence"
              value={spec.cadence}
              onChange={(e) => set("cadence", e.target.value as ShowSpec["cadence"])}
            >
              {CADENCES.map((c) => (
                <option key={c} value={c}>
                  {CADENCE_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          {spec.cadence !== "manual" ? (
            <div>
              <label htmlFor="spec-time">At what time?</label>
              <input
                id="spec-time"
                type="time"
                value={spec.schedule_time}
                onChange={(e) => set("schedule_time", e.target.value)}
              />
            </div>
          ) : null}
          <div>
            <label htmlFor="spec-minutes">6. How long?</label>
            <select
              id="spec-minutes"
              value={spec.target_minutes}
              onChange={(e) => set("target_minutes", Number(e.target.value))}
            >
              {lengths.map((m) => (
                <option key={m} value={m}>
                  About {m} minutes
                </option>
              ))}
            </select>
          </div>
        </div>
        {spec.cadence === "days" ? (
          <div style={{ marginTop: 8 }}>
            <span className="muted">Tap the days it should come out:</span>
            <div className="wizard-choices wizard-choices-row" role="group" aria-label="Days it comes out" style={{ flexWrap: "wrap", marginTop: 4 }}>
              {DAY_SHORT.map((label, i) => {
                const day = i + 1;
                const on = spec.days.includes(day);
                return (
                  <button
                    key={label}
                    type="button"
                    className={`wizard-choice${on ? " wizard-choice-selected" : ""}`}
                    aria-pressed={on}
                    onClick={() =>
                      set("days", on ? spec.days.filter((d) => d !== day) : [...spec.days, day].sort((a, b) => a - b))
                    }
                  >
                    <span className="wizard-choice-title">{label}</span>
                  </button>
                );
              })}
            </div>
            {spec.days.length === 0 ? <p className="error" style={{ marginTop: 4 }}>Pick at least one day.</p> : null}
          </div>
        ) : null}
        {spec.cadence !== "manual" ? (
          <p className="muted" style={{ marginTop: 4 }}>
            {spec.cadence === "twice_daily" ? "Twice a day means this time and 12 hours later. " : ""}
            Times are in {spec.timezone}.
          </p>
        ) : (
          <p className="muted" style={{ marginTop: 4 }}>Manual means episodes are made only when you press Generate.</p>
        )}
        </div>

        <h3 style={{ marginTop: 20 }}>Tricky words</h3>
        <label htmlFor="spec-pron" id="tricky-words">How should the host say them? (optional)</label>
        <p className="muted" style={{ marginTop: 0 }}>
          Names, short forms, or words the voice gets wrong. One per line: word = how to say it.
          Words that must never be said on air go here too, with what to say instead.
        </p>
        <textarea
          id="spec-pron"
          rows={4}
          value={pronText}
          onChange={(e) => {
            setDirty(true);
            setPronText(e.target.value);
          }}
          placeholder={"rebound = REE-bound\nRBI = R B I\nWembanyama = wem-ban-YAH-mah"}
        />
        <TrickyWordsFinder
          showId={editShowId}
          getText={() => [spec.title, body].join("\n\n")}
          have={parseTrickyWords(pronText).map((p) => p.term)}
          onAdd={(t, s) => {
            setDirty(true);
            setPronText((cur) => (cur.trim() ? `${cur.replace(/\s+$/, "")}\n` : "") + `${t} = ${s}`);
          }}
        />

        <details open={moreOpen} onToggle={(e) => setMoreOpen((e.target as HTMLDetailsElement).open)} style={{ marginTop: 16 }}>
          <summary>More options (all optional)</summary>

          <label htmlFor="spec-tagline">Motto</label>
          <input
            id="spec-tagline"
            value={spec.tagline}
            onChange={(e) => set("tagline", e.target.value)}
            placeholder={taglineFrom(answers.about) || "e.g. Markets in five minutes."}
          />
          <p className="muted" style={{ marginTop: 4 }}>
            A short line shown under the show&apos;s name. Leave it blank and we&apos;ll use your first sentence.
          </p>

          <div className="row">
            <div>
              <label htmlFor="spec-host">Host name</label>
              <input id="spec-host" value={host(0).name} onChange={(e) => setHost(0, "name", e.target.value)} />
            </div>
            <div>
              <label htmlFor="spec-host2">Second host</label>
              <input id="spec-host2" list="host-names" value={host(1).name} onChange={(e) => setHost(1, "name", e.target.value)} />
            </div>
            <div>
              <label htmlFor="spec-voice">Voice</label>
              {(() => {
                const v = host(0).voice;
                const isKnown = !v || VOICE_CATALOG.some((o) => o.id === v);
                const CUSTOM = "__custom__";
                return (
                  <>
                    <select
                      id="spec-voice"
                      value={isKnown ? v : CUSTOM}
                      onChange={(e) => {
                        if (e.target.value === CUSTOM) setHost(0, "voice", " ");
                        else setHost(0, "voice", e.target.value);
                      }}
                    >
                      <option value="">Default (your Settings voice)</option>
                      <optgroup label="Free voices">
                        {VOICE_CATALOG.filter((o) => o.source === "edge").map((o) => (
                          <option key={o.id} value={o.id}>{o.label}</option>
                        ))}
                      </optgroup>
                      <optgroup label="OpenAI voices (paid, needs your key)">
                        {VOICE_CATALOG.filter((o) => o.source === "openai").map((o) => (
                          <option key={o.id} value={o.id}>{o.label}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Free, on your own computer (Kokoro)">
                        {VOICE_CATALOG.filter((o) => o.source === "kokoro").map((o) => (
                          <option key={o.id} value={o.id}>{o.label}</option>
                        ))}
                      </optgroup>
                      <option value={CUSTOM}>Custom (type a voice name below)</option>
                    </select>
                    {!isKnown ? (
                      <input
                        style={{ marginTop: 6 }}
                        placeholder="Your local or ElevenLabs voice name"
                        value={v.trim()}
                        onChange={(e) => setHost(0, "voice", e.target.value)}
                      />
                    ) : null}
                  </>
                );
              })()}
              <p className="muted" style={{ marginTop: 4, fontSize: 12 }}>
                Free voices cost nothing. OpenAI voices need your key. Custom is for your own cloned voice.
              </p>
            </div>
          </div>
          {HOST_PRESETS.length ? (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {HOST_PRESETS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setHost(0, "voice", h.voice);
                  }}
                  title={h.label}
                >
                  {h.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="row">
            <div>
              <label htmlFor="spec-narration">Who reads it?</label>
              <select
                id="spec-narration"
                value={spec.narration_mode}
                onChange={(e) => set("narration_mode", e.target.value as ShowSpec["narration_mode"])}
              >
                <option value="auto">The app reads it aloud</option>
                <option value="external">I&apos;ll record it myself</option>
              </select>
            </div>
            <div>
              <label htmlFor="spec-tz">Time zone</label>
              <input id="spec-tz" list="tz-list" value={spec.timezone} onChange={(e) => set("timezone", e.target.value)} />
              <datalist id="tz-list">
                {TIMEZONE_OPTIONS.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
            </div>
          </div>

          <label htmlFor="spec-video-url">External video podcast URL (optional)</label>
          <input
            id="spec-video-url"
            type="url"
            placeholder="https://…"
            value={spec.video_url}
            onChange={(e) => set("video_url", e.target.value)}
          />
          <p className="muted" style={{ marginTop: 4 }}>
            Add an HTTPS link to a video podcast hosted outside NEON. It will appear on the public show page.
          </p>

          <label htmlFor="spec-body">Full show brief</label>
          <textarea
            id="spec-body"
            rows={10}
            value={body}
            onChange={(e) => {
              setDirty(true);
              setRawBody(e.target.value);
            }}
          />
          <p className="muted" style={{ marginTop: 4 }}>
            This is what the host reads before every episode. It&apos;s built from your answers; editing it here
            replaces them.{" "}
            {rawBody !== null ? (
              <button type="button" className="linklike" onClick={() => setRawBody(null)}>
                Go back to my answers
              </button>
            ) : (
              <button
                type="button"
                className="linklike"
                onClick={() => {
                  setDirty(true);
                  setRawBody([body, BODY_TEMPLATE].filter(Boolean).join("\n\n"));
                }}
              >
                Add the detailed template (segments, sources, rules)
              </button>
            )}
          </p>

          <p className="muted" style={{ marginTop: 12 }}>
            Show file: a copy of everything on this page that you can keep or reuse.{" "}
            <button type="button" className="linklike" onClick={() => fileRef.current?.click()}>
              Fill in from a show file
            </button>{" "}
            ·{" "}
            <button type="button" className="linklike" onClick={download}>
              Save a copy as a file
            </button>
          </p>
        </details>

        {errors.length ? (
          <ul className="error">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        ) : null}
        {notice ? (
          <p className="muted">
            {notice}{" "}
            {dirty && !editing ? (
              <button type="button" className="linklike" onClick={startOver}>
                Start over
              </button>
            ) : null}
          </p>
        ) : null}
        <div style={{ marginTop: 14 }}>
          <button type="submit" disabled={busy || !spec.title.trim()}>
            {busy ? (editing ? "Saving…" : "Creating…") : editing ? "Save changes" : "Create show"}
          </button>
          {editing ? (
            <a className="btn secondary" style={{ marginLeft: 8 }} href={`/shows/${editShowId}`}>
              Cancel, change nothing
            </a>
          ) : null}
        </div>
      </form>
    </div>
  );
}
