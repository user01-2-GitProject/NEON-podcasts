"use client";

// Mobile-first, one-question-per-page new-show wizard. Every question lives
// in lib/wizard-steps.ts, so adding or trimming questions never touches this
// file. Each screen is small, finger-friendly and carries Back + Skip +
// Next; Save goes to localStorage on every keystroke so a closed tab
// doesn't lose progress.
//
// The walk is grouped into tabs (Show / Host 1 / Host 2 if two hosts), with a
// review screen at the very end showing every filled answer as a one-sentence
// preview. Create requires a two-click confirm ("are you sure?") because
// changes after Create start costing money. Finish creates the show from
// the answers and redirects to the show page, whose Edit show button keeps
// editing.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { HOST_PRESETS } from "@/lib/voices";
import { exampleForFormat, exampleListenPath } from "@/lib/example-shows";
import { parseTrickyWords } from "@/lib/pronounce";
import { DAY_SHORT, cadenceLabel, firstSlot, cleanDays, type Cadence } from "@/lib/cadence";
import TrickyWordsFinder from "@/components/TrickyWordsFinder";
import ShowPreview from "@/components/ShowPreview";
import { makeEpisodeAudio, pollRun, readJson } from "@/components/generation-client";
import {
  CUSTOM_HOST,
  EMPTY_WIZARD,
  brandedTitle,
  cadenceFromAnswer,
  composeWizardBody,
  formatIdFromLabel,
  grayedChoices,
  hostPreset,
  minutesFromLengthAnswer,
  readMulti,
  reviewLines,
  stepsByTab,
  wizardProgress,
  writeMulti,
  wizardHost,
  type WizardDraft,
  type WizardStep,
} from "@/lib/wizard-steps";

const DRAFT_KEY = "neon.wizard.draft.v2";

export default function ShowWizard() {
  const router = useRouter();
  const [draft, setDraft] = useState<WizardDraft>(EMPTY_WIZARD);
  const [stepIdx, setStepIdx] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const firstInput = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { draft?: WizardDraft; stepIdx?: number };
        if (saved.draft) setDraft({ ...EMPTY_WIZARD, ...saved.draft, answers: { ...EMPTY_WIZARD.answers, ...saved.draft.answers } });
        if (typeof saved.stepIdx === "number") setStepIdx(saved.stepIdx);
      }
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ draft, stepIdx })); } catch {}
  }, [draft, stepIdx, loaded]);

  // Flatten the tab/step tree into one ordered list; each slot carries the
  // tab it belongs to so the header can say "Show · 5 of 20".
  const tabs = useMemo(() => stepsByTab(draft), [draft]);
  const flat = useMemo(() => tabs.flatMap((t) => t.steps.map((s) => ({ step: s, tab: t.tab }))), [tabs]);
  const clampedIdx = Math.min(stepIdx, Math.max(0, flat.length - 1));
  const slot = flat[clampedIdx];
  const step = slot?.step;
  const tabInfo = slot?.tab;

  const progress = step ? wizardProgress(step.id) : { current: 1, total: 1 };

  useEffect(() => {
    window.scrollTo(0, 0);
    firstInput.current?.focus();
  }, [clampedIdx, step?.id, reviewing]);

  function setAnswer(id: string, value: string) {
    if (id === "title") setDraft((d) => ({ ...d, title: value }));
    else if (id === "format") setDraft((d) => ({ ...d, format: formatIdFromLabel(value), answers: { ...d.answers, format: value } }));
    else if (id === "host_count") setDraft((d) => ({ ...d, host_count: value === "Two hosts" ? 2 : 1, answers: { ...d.answers, host_count: value } }));
    else setDraft((d) => ({ ...d, answers: { ...d.answers, [id]: value } }));
  }
  function valueFor(step: WizardStep): string {
    if (step.id === "title") return draft.title;
    return draft.answers[step.id] ?? "";
  }

  const atLastStep = clampedIdx === flat.length - 1;
  const canNext = step?.required ? valueFor(step).trim().length > 0 : true;

  async function finish() {
    setBusy(true);
    setGenerationProgress("Creating show…");
    setError(null);
    try {
      // Hosts must have a name (lib/show-spec.ts validateShowSpec). wizardHost
      // uses the selected preset only for voice/persona; names are always user-entered.
      const hosts = draft.host_count === 2 ? [wizardHost(draft, 1), wizardHost(draft, 2)] : [wizardHost(draft, 1)];
      const cadence = cadenceFromAnswer(draft.answers.cadence);
      const body = composeWizardBody(draft);
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
      const days = cleanDays((draft.answers.schedule_days || "").split(",").map(Number).filter(Boolean));
      const spec = {
        title: brandedTitle(draft.title),
        tagline: "",
        hosts,
        cadence,
        schedule_time: draft.answers.schedule_time?.trim() || "08:00",
        timezone: tz,
        days,
        target_minutes: minutesFromLengthAnswer(draft.answers.length, 10),
        language: "en",
        explicit: /explicit/i.test(draft.answers.explicit || ""),
        narration_mode: "auto",
        image_url: "",
        body,
        pronunciations: parseTrickyWords(draft.answers.tricky_words || ""),
      };
      const res = await fetch("/api/shows/spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec }),
      });
      const data = await readJson<{ show: { id: string } }>(res, "create-show");
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      // Honor "Make the first full episode now?" from the review screen.
      let runId = "";
      if (draft.answers.preview === "yes") {
        const response = await fetch(`/api/shows/${data.show.id}/generate`, { method: "POST" });
        runId = (await readJson<{ runId: string }>(response, "wizard-start-generation")).runId;
        setGenerationProgress("Writing script…");
        const run = await pollRun(runId);
        if (run.status === "failed") throw new Error(run.error || "Generation didn't finish — try again");
        if (!run.episodeId) throw new Error("Episode was created without an episode id. Please try again.");
        setGenerationProgress("Making audio…");
        await makeEpisodeAudio(run.episodeId, runId);
      }
      router.push(`/shows/${data.show.id}?from=wizard`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setConfirming(false);
    } finally {
      setBusy(false);
      setGenerationProgress(null);
    }
  }

  if (!loaded) return <p className="muted">Loading…</p>;

  // ---- Review phase: shown after the last step. ----
  if (reviewing) {
    const lines = reviewLines(draft);
    // Same host and voice that Create will save (wizardHost).
    const host1 = wizardHost(draft, 1);
    const previewHost = host1.name;
    const previewVoice = host1.voice;
    const previewAnswer = draft.answers.preview ?? "yes";
    return (
      <div className="wizard">
        <div className="wizard-tab-header">
          <span className="wizard-tab-label">Review</span>
          <span className="wizard-tab-pos muted">Last stop before Create</span>
        </div>
        <div className="wizard-card">
          <h2>Your show so far</h2>
          <p className="muted">
            It'll be called <strong>{brandedTitle(draft.title) || "(untitled)"}</strong>.
            Tap <em>Back</em> to change anything, or create the show below.
          </p>
          {lines.length ? (
            <dl className="wizard-review">
              {lines.map(({ step, line }) => (
                <div key={step.id} className="wizard-review-row">
                  <dt>{step.question}</dt>
                  <dd>{line}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="muted">You skipped every question — we'll use sensible defaults.</p>
          )}
          <ScheduleSummary draft={draft} />
          <hr style={{ margin: "16px 0", borderColor: "var(--tint-2)" }} />
          <ShowPreview
            draft={draft}
            hostName={previewHost}
            voice={previewVoice}
            onVoiceChange={(v) => setAnswer("host1_voice", v)}
          />
          <hr style={{ margin: "16px 0", borderColor: "var(--tint-2)" }} />
          <h3 style={{ marginTop: 0 }}>Make the first full episode now?</h3>
          <p className="muted">You can also do this later from the show page.</p>
          <div className="wizard-choices wizard-choices-row">
            {["yes", "no"].map((c) => (
              <button
                key={c}
                type="button"
                className={`wizard-choice${previewAnswer === c ? " wizard-choice-selected" : ""}`}
                aria-pressed={previewAnswer === c}
                onClick={() => setAnswer("preview", c)}
              >
                <span className="wizard-choice-title">{c === "yes" ? "Yes" : "No"}</span>
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="error">{error}</p> : null}
        <div className="wizard-nav">
          <button type="button" className="btn secondary" disabled={busy} onClick={() => router.push("/")}>
            Cancel
          </button>
          <button type="button" className="btn secondary" disabled={busy} onClick={() => { setReviewing(false); setConfirming(false); }}>
            Back
          </button>
          {confirming ? (
            <>
              <button type="button" className="btn secondary" disabled={busy} onClick={() => setConfirming(false)}>
                Keep editing
              </button>
              <button type="button" className="btn primary" disabled={busy} onClick={() => void finish()}>
                {busy ? generationProgress || "Creating…" : "Yes, create it"}
              </button>
            </>
          ) : (
            <button type="button" className="btn primary" disabled={busy || draft.title.trim().length === 0} onClick={() => setConfirming(true)}>
              Create show
            </button>
          )}
        </div>
        {confirming ? (
          <p className="muted" style={{ marginTop: 8, fontSize: 13, textAlign: "center" }}>
            Changes after Create start costing a bit per edit.
          </p>
        ) : (
          <p className="muted" style={{ marginTop: 8, fontSize: 13, textAlign: "center" }}>
            Three free changes after the show is made.
          </p>
        )}
      </div>
    );
  }

  // ---- Step phase. ----
  if (!step || !tabInfo) return <p className="muted">Loading…</p>;

  return (
    <div className="wizard">
      <div className="wizard-tab-header">
        <span className="wizard-tab-label">{tabInfo.label}</span>
        <span className="wizard-tab-pos muted">Step {progress.current} of {progress.total}</span>
      </div>
      <WizardProgress current={progress.current} total={progress.total} />
      <div className="wizard-card">
        <StepView step={step} value={valueFor(step)} onChange={(v) => setAnswer(step.id, v)} firstRef={firstInput} />
        {step.id === "title" || step.id === "format" ? (
          // A finished show to copy the feel of. The draft saves as you type,
          // so leaving for /listen doesn't lose their answers.
          (() => {
            const example = exampleForFormat(draft.format);
            return (
              <p className="muted" style={{ marginTop: 16 }}>
                Want a model?{" "}
                <Link href={exampleListenPath(example)}>See a show like this</Link>
                {" — "}{example.title} ({example.formatLabel}).
              </p>
            );
          })()
        ) : null}
        {(step.id === "host1_preset" || step.id === "host2_preset") && valueFor(step) && valueFor(step) !== CUSTOM_HOST ? (
          // Hear the picked host right here, before moving on (jimmy, Nov 26).
          // The preview uses whatever's filled in so far; onVoiceChange lets
          // you A/B voices without leaving the host step.
          (() => {
            const slot = step.id === "host1_preset" ? 1 : 2;
            const host = wizardHost(draft, slot);
            const voiceKey = slot === 1 ? "host1_voice" : "host2_voice";
            return (
              <div style={{ marginTop: 16 }}>
                <ShowPreview
                  draft={draft}
                  hostName={host.name || "Host"}
                  voice={draft.answers[voiceKey] || host.voice}
                  onVoiceChange={(v) => setAnswer(voiceKey, v)}
                />
              </div>
            );
          })()
        ) : null}
        {step.id === "tricky_words" ? (
          // Look through what they've typed so far (no show exists yet).
          <TrickyWordsFinder
            getText={() => [draft.title, ...Object.entries(draft.answers).filter(([k]) => k !== "tricky_words").map(([, v]) => v)].join("\n")}
            have={parseTrickyWords(valueFor(step)).map((p) => p.term)}
            onAdd={(t, s) => {
              setDraft((d) => {
                const cur = d.answers.tricky_words || "";
                const next = (cur.trim() ? `${cur.replace(/\s+$/, "")}\n` : "") + `${t} = ${s}`;
                return { ...d, answers: { ...d.answers, tricky_words: next } };
              });
            }}
          />
        ) : null}
      </div>
      {error ? <p className="error">{error}</p> : null}
      <div className="wizard-nav">
        <button
          type="button"
          className="btn secondary"
          onClick={() => setStepIdx(Math.max(0, clampedIdx - 1))}
          disabled={clampedIdx === 0 || busy}
        >
          Back
        </button>
        {!step.required ? (
          <button
            type="button"
            className="btn secondary"
            onClick={() => (atLastStep ? setReviewing(true) : setStepIdx(clampedIdx + 1))}
            disabled={busy}
          >
            Skip for now
          </button>
        ) : null}
        {atLastStep ? (
          <button type="button" className="btn primary" disabled={!canNext || busy} onClick={() => setReviewing(true)}>
            Review and create
          </button>
        ) : (
          <button type="button" className="btn primary" disabled={!canNext || busy} onClick={() => setStepIdx(clampedIdx + 1)}>
            Next
          </button>
        )}
      </div>
      <p className="muted" style={{ marginTop: 8, fontSize: 13, textAlign: "center" }}>
        Your answers save as you go. Three free changes after the show is made.
      </p>
      <p className="muted" style={{ marginTop: 4, fontSize: 12, textAlign: "center" }}>
        Done with the wizard?{" "}
        <button type="button" className="linklike" onClick={() => setReviewing(true)} disabled={busy}>
          Skip ahead to review
        </button>
        , or <Link href="/">cancel</Link>.
      </p>
    </div>
  );
}

function WizardProgress({ current, total }: { current: number; total: number }) {
  return (
    <div className="wizard-progress" aria-label={`Step ${current} of ${total}`}>
      <div className="wizard-progress-bar" style={{ width: `${(current / total) * 100}%` }} />
      <span className="wizard-progress-label">{current} / {total}</span>
    </div>
  );
}

function StepView({ step, value, onChange, firstRef }: {
  step: WizardStep;
  value: string;
  onChange: (v: string) => void;
  firstRef: React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement | null>;
}) {
  const textareaMax = step.maxLength || 2000;
  const charsLeft = step.type === "textarea" && step.maxLength ? Math.max(0, step.maxLength - value.length) : null;
  return (
    <>
      <h2>{step.question}</h2>
      {step.help ? <p className="muted">{step.help}</p> : null}
      {step.type === "text" ? (
        <input
          ref={(el) => { firstRef.current = el; }}
          className="wizard-input"
          value={value}
          placeholder={step.placeholder || ""}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          maxLength={step.maxLength || 200}
        />
      ) : step.type === "textarea" ? (
        <>
          <textarea
            ref={(el) => { firstRef.current = el; }}
            className="wizard-input"
            rows={5}
            value={value}
            placeholder={step.placeholder || ""}
            onChange={(e) => onChange(e.target.value.slice(0, textareaMax))}
            maxLength={textareaMax}
          />
          {charsLeft !== null ? (
            <p className="muted" style={{ marginTop: 4, fontSize: 12, textAlign: "right" }}>
              {charsLeft.toLocaleString()} characters left
            </p>
          ) : null}
        </>
      ) : step.type === "choice" ? (
        <div className="wizard-choices">
          {(step.choices || []).map((c, i) => (
            <button
              key={c}
              ref={i === 0 ? ((el) => { firstRef.current = el; }) : undefined}
              type="button"
              className={`wizard-choice${value === c ? " wizard-choice-selected" : ""}`}
              aria-pressed={value === c}
              onClick={() => onChange(c)}
            >
              <span className="wizard-choice-title">{c}</span>
            </button>
          ))}
        </div>
      ) : step.type === "yesno" ? (
        <div className="wizard-choices wizard-choices-row">
          {["yes", "no"].map((c, i) => (
            <button
              key={c}
              ref={i === 0 ? ((el) => { firstRef.current = el; }) : undefined}
              type="button"
              className={`wizard-choice${value === c ? " wizard-choice-selected" : ""}`}
              aria-pressed={value === c}
              onClick={() => onChange(c)}
            >
              <span className="wizard-choice-title">{c === "yes" ? "Yes" : "No"}</span>
            </button>
          ))}
        </div>
      ) : step.type === "multi" ? (
        <div className="wizard-choices">
          {(() => {
            const picked = readMulti(value);
            const gray = new Set(grayedChoices(step, picked));
            return (step.choices || []).map((c, i) => {
              const isPicked = picked.includes(c);
              const isGray = !isPicked && gray.has(c);
              return (
                <button
                  key={c}
                  ref={i === 0 ? ((el) => { firstRef.current = el; }) : undefined}
                  type="button"
                  disabled={isGray}
                  className={`wizard-choice${isPicked ? " wizard-choice-selected" : ""}${isGray ? " wizard-choice-gray" : ""}`}
                  aria-pressed={isPicked}
                  onClick={() => {
                    const next = isPicked ? picked.filter((p) => p !== c) : [...picked, c];
                    onChange(writeMulti(next));
                  }}
                >
                  <span className="wizard-choice-title">{c}</span>
                </button>
              );
            });
          })()}
        </div>
      ) : step.type === "host" ? (
        <div className="wizard-choices">
          {HOST_PRESETS.map((h, i) => (
            <button
              key={h.id}
              ref={i === 0 ? ((el) => { firstRef.current = el; }) : undefined}
              type="button"
              className={`wizard-choice${value === h.id ? " wizard-choice-selected" : ""}`}
              aria-pressed={value === h.id}
              onClick={() => onChange(h.id)}
            >
              <span className="wizard-choice-title">{h.label}</span>
              <span className="muted" style={{ fontSize: 13 }}>{h.blurb}</span>
            </button>
          ))}
          <button
            type="button"
            className={`wizard-choice${value === CUSTOM_HOST ? " wizard-choice-selected" : ""}`}
            aria-pressed={value === CUSTOM_HOST}
            onClick={() => onChange(CUSTOM_HOST)}
          >
            <span className="wizard-choice-title">Build my own</span>
            <span className="muted" style={{ fontSize: 13 }}>Give them a name, then tell us about them.</span>
          </button>
          <p className="muted" style={{ fontSize: 12, margin: "4px 0 0" }}>All of these voices are free.</p>
        </div>
      ) : step.type === "time" ? (
        <>
          <input
            ref={(el) => { firstRef.current = el; }}
            className="wizard-input"
            type="time"
            value={value || "08:00"}
            onChange={(e) => onChange(e.target.value)}
            style={{ fontSize: 24, padding: "12px 16px", maxWidth: 200 }}
          />
          <p className="muted" style={{ marginTop: 8 }}>
            Times are in {Intl.DateTimeFormat().resolvedOptions().timeZone || "your local time zone"}.
          </p>
        </>
      ) : step.type === "days" ? (
        (() => {
          const picked = (value || "").split(",").map(Number).filter(Boolean);
          return (
            <>
              <div className="wizard-choices wizard-choices-row" role="group" aria-label="Days" style={{ flexWrap: "wrap" }}>
                {DAY_SHORT.map((label, i) => {
                  const day = i + 1;
                  const on = picked.includes(day);
                  return (
                    <button
                      key={label}
                      ref={i === 0 ? ((el) => { firstRef.current = el; }) : undefined}
                      type="button"
                      className={`wizard-choice${on ? " wizard-choice-selected" : ""}`}
                      aria-pressed={on}
                      onClick={() => {
                        const next = on ? picked.filter((d) => d !== day) : [...picked, day].sort((a, b) => a - b);
                        onChange(next.join(","));
                      }}
                    >
                      <span className="wizard-choice-title">{label}</span>
                    </button>
                  );
                })}
              </div>
              {picked.length === 0 ? <p className="error" style={{ marginTop: 4 }}>Pick at least one day.</p> : null}
            </>
          );
        })()
      ) : step.type === "scale" ? (
        <div className="wizard-scale">
          <div className="wizard-scale-labels">
            <span>{step.minLabel || String(step.min ?? 1)}</span>
            <span>{step.maxLabel || String(step.max ?? 5)}</span>
          </div>
          <div className="wizard-scale-dots">
            {Array.from({ length: (step.max ?? 5) - (step.min ?? 1) + 1 }, (_, i) => (step.min ?? 1) + i).map((n, i) => (
              <button
                key={n}
                ref={i === 0 ? ((el) => { firstRef.current = el; }) : undefined}
                type="button"
                className={`wizard-scale-dot${value === String(n) ? " wizard-scale-dot-selected" : ""}`}
                onClick={() => onChange(String(n))}
                aria-label={`${n}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

function ScheduleSummary({ draft }: { draft: WizardDraft }) {
  const cadence = cadenceFromAnswer(draft.answers.cadence) as Cadence;
  const time = draft.answers.schedule_time?.trim() || "08:00";
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  const days = cleanDays((draft.answers.schedule_days || "").split(",").map(Number).filter(Boolean));

  if (cadence === "manual" || !draft.answers.cadence) {
    return (
      <div style={{ margin: "16px 0", padding: "12px 16px", background: "var(--tint-1)", borderRadius: 8 }}>
        <strong>Schedule:</strong> Episodes are made only when you press Generate.
        <p className="muted" style={{ marginTop: 4, marginBottom: 0, fontSize: 13 }}>
          You can set up automatic episodes later from the show page.
        </p>
      </div>
    );
  }

  const [h, m] = time.split(":").map(Number);
  const ampm = h === 0 ? "12:00 AM" : h < 12 ? `${h}:${String(m).padStart(2, "0")} AM` : h === 12 ? `12:${String(m).padStart(2, "0")} PM` : `${h - 12}:${String(m).padStart(2, "0")} PM`;
  const tzShort = (() => {
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value || tz;
    } catch { return tz; }
  })();

  const label = cadenceLabel(cadence, days);
  const summary = `New episode ${label.toLowerCase()} at ${ampm} ${tzShort}`;

  const nextDates: string[] = [];
  let cursor = new Date();
  for (let i = 0; i < 3; i++) {
    const slot = firstSlot(cadence, time, tz, cursor, days);
    if (!slot) break;
    nextDates.push(slot.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: tz }));
    cursor = new Date(slot.getTime() + 60_000);
  }

  return (
    <div style={{ margin: "16px 0", padding: "12px 16px", background: "var(--tint-1)", borderRadius: 8 }}>
      <strong>{summary}</strong>
      {nextDates.length > 0 && (
        <>
          <p className="muted" style={{ marginTop: 8, marginBottom: 4, fontSize: 13 }}>Next episodes:</p>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14 }}>
            {nextDates.map((d) => <li key={d}>{d}</li>)}
          </ul>
        </>
      )}
    </div>
  );
}
