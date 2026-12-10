/**
 * Browser-side audiogram video renderer.
 *
 * Takes an episode's audio + cover art + script text and composites an MP4/WebM
 * video using Canvas + MediaRecorder. No server-side ffmpeg needed.
 */

export type VideoFormat = "square" | "vertical";

export interface VideoRenderOptions {
  audioUrl: string;
  coverUrl: string;
  title: string;
  script: string;
  showTitle: string;
  format: VideoFormat;
  /** Max duration in seconds (0 = full episode). */
  maxDuration?: number;
  onProgress?: (pct: number) => void;
}

interface WordTiming {
  word: string;
  start: number;
  end: number;
}

const SQUARE = { width: 1080, height: 1080 };
const VERTICAL = { width: 1080, height: 1920 };

function dims(format: VideoFormat) {
  return format === "vertical" ? VERTICAL : SQUARE;
}

function estimateWordTimings(script: string, totalDuration: number): WordTiming[] {
  const words = script.replace(/\n+/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const perWord = totalDuration / words.length;
  return words.map((word, i) => ({
    word,
    start: i * perWord,
    end: (i + 1) * perWord,
  }));
}

function currentCaption(timings: WordTiming[], time: number, windowSize = 8): string {
  const idx = timings.findIndex((w) => time >= w.start && time < w.end);
  if (idx < 0) return "";
  const start = Math.max(0, idx - Math.floor(windowSize / 2));
  const end = Math.min(timings.length, start + windowSize);
  return timings
    .slice(start, end)
    .map((w, i) => (i + start === idx ? `«${w.word}»` : w.word))
    .join(" ");
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  coverImg: HTMLImageElement,
  format: VideoFormat,
  title: string,
  showTitle: string,
  time: number,
  duration: number,
  freqData: Uint8Array,
  timings: WordTiming[],
) {
  const { width, height } = dims(format);

  // Background: dark with slight gradient
  ctx.fillStyle = "#0a0a0f";
  ctx.fillRect(0, 0, width, height);

  if (format === "square") {
    drawSquareLayout(ctx, coverImg, width, height, title, showTitle, time, duration, freqData, timings);
  } else {
    drawVerticalLayout(ctx, coverImg, width, height, title, showTitle, time, duration, freqData, timings);
  }
}

function drawSquareLayout(
  ctx: CanvasRenderingContext2D,
  coverImg: HTMLImageElement,
  w: number,
  h: number,
  title: string,
  showTitle: string,
  time: number,
  duration: number,
  freqData: Uint8Array,
  timings: WordTiming[],
) {
  const pad = 60;

  // Cover art (centered, top portion)
  const coverSize = 400;
  const cx = (w - coverSize) / 2;
  const cy = pad + 40;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, cx, cy, coverSize, coverSize, 24);
  ctx.clip();
  ctx.drawImage(coverImg, cx, cy, coverSize, coverSize);
  ctx.restore();

  // Show title
  ctx.fillStyle = "#888";
  ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(showTitle.toUpperCase(), w / 2, cy + coverSize + 50, w - pad * 2);

  // Episode title
  ctx.fillStyle = "#fff";
  ctx.font = "bold 42px system-ui, -apple-system, sans-serif";
  wrapText(ctx, title, w / 2, cy + coverSize + 100, w - pad * 2, 50);

  // Waveform bars
  const barY = h - 280;
  drawWaveform(ctx, freqData, pad, barY, w - pad * 2, 80);

  // Progress bar
  const pct = duration > 0 ? time / duration : 0;
  const barTop = h - 180;
  ctx.fillStyle = "#222";
  roundRect(ctx, pad, barTop, w - pad * 2, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#fff";
  roundRect(ctx, pad, barTop, (w - pad * 2) * pct, 8, 4);
  ctx.fill();

  // Time
  ctx.fillStyle = "#888";
  ctx.font = "24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(fmtTime(time), pad, barTop + 36);
  ctx.textAlign = "right";
  ctx.fillText(fmtTime(duration), w - pad, barTop + 36);

  // Captions
  const caption = currentCaption(timings, time);
  if (caption) {
    ctx.fillStyle = "#ccc";
    ctx.font = "28px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    const cleaned = caption.replace(/«/g, "").replace(/»/g, "");
    ctx.fillText(cleaned, w / 2, h - 100, w - pad * 2);
  }

  // NEON watermark
  drawWatermark(ctx, w, h);
}

function drawVerticalLayout(
  ctx: CanvasRenderingContext2D,
  coverImg: HTMLImageElement,
  w: number,
  h: number,
  title: string,
  showTitle: string,
  time: number,
  duration: number,
  freqData: Uint8Array,
  timings: WordTiming[],
) {
  const pad = 60;

  // Cover art (larger, centered)
  const coverSize = 600;
  const cx = (w - coverSize) / 2;
  const cy = 200;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, cx, cy, coverSize, coverSize, 32);
  ctx.clip();
  ctx.drawImage(coverImg, cx, cy, coverSize, coverSize);
  ctx.restore();

  // Show title
  ctx.fillStyle = "#888";
  ctx.font = "bold 32px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(showTitle.toUpperCase(), w / 2, cy + coverSize + 60, w - pad * 2);

  // Episode title
  ctx.fillStyle = "#fff";
  ctx.font = "bold 48px system-ui, -apple-system, sans-serif";
  wrapText(ctx, title, w / 2, cy + coverSize + 120, w - pad * 2, 56);

  // Waveform bars
  const barY = h - 600;
  drawWaveform(ctx, freqData, pad, barY, w - pad * 2, 100);

  // Captions (larger for vertical)
  const caption = currentCaption(timings, time, 6);
  if (caption) {
    ctx.fillStyle = "#fff";
    ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    const cleaned = caption.replace(/«/g, "").replace(/»/g, "");
    wrapText(ctx, cleaned, w / 2, h - 420, w - pad * 2, 44);
  }

  // Progress bar
  const pct = duration > 0 ? time / duration : 0;
  const barTop = h - 300;
  ctx.fillStyle = "#222";
  roundRect(ctx, pad, barTop, w - pad * 2, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#fff";
  roundRect(ctx, pad, barTop, (w - pad * 2) * pct, 8, 4);
  ctx.fill();

  // Time
  ctx.fillStyle = "#888";
  ctx.font = "24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(fmtTime(time), pad, barTop + 40);
  ctx.textAlign = "right";
  ctx.fillText(fmtTime(duration), w - pad, barTop + 40);

  drawWatermark(ctx, w, h);
}

function drawWaveform(
  ctx: CanvasRenderingContext2D,
  freqData: Uint8Array,
  x: number,
  y: number,
  width: number,
  maxHeight: number,
) {
  const bars = 48;
  const barWidth = width / bars - 4;
  const step = Math.floor(freqData.length / bars);

  for (let i = 0; i < bars; i++) {
    const val = freqData[i * step] / 255;
    const barH = Math.max(4, val * maxHeight);
    const bx = x + i * (barWidth + 4);

    const gradient = ctx.createLinearGradient(bx, y + maxHeight - barH, bx, y + maxHeight);
    gradient.addColorStop(0, "rgba(255, 255, 255, 0.9)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0.3)");
    ctx.fillStyle = gradient;
    roundRect(ctx, bx, y + maxHeight - barH, barWidth, barH, 3);
    ctx.fill();
  }
}

function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
  ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("NEON", w - 30, h - 20);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let lineY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, lineY);
}

function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export async function renderVideo(opts: VideoRenderOptions): Promise<Blob> {
  const { audioUrl, coverUrl, title, script, showTitle, format, maxDuration = 0, onProgress } = opts;
  const { width, height } = dims(format);

  // Load cover image
  const coverImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load cover art"));
    img.src = coverUrl;
  });

  // Load and decode audio
  const audioCtx = new AudioContext();
  const audioResponse = await fetch(audioUrl);
  const audioBuffer = await audioCtx.decodeAudioData(await audioResponse.arrayBuffer());
  const totalDuration = maxDuration > 0 ? Math.min(maxDuration, audioBuffer.duration) : audioBuffer.duration;

  const timings = estimateWordTimings(script, totalDuration);

  // Set up canvas
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Create an offline audio source for playback + analysis
  const offlineCtx = new OfflineAudioContext(
    audioBuffer.numberOfChannels,
    Math.ceil(totalDuration * audioBuffer.sampleRate),
    audioBuffer.sampleRate,
  );
  const offlineSrc = offlineCtx.createBufferSource();
  offlineSrc.buffer = audioBuffer;
  offlineSrc.connect(offlineCtx.destination);
  offlineSrc.start(0, 0, totalDuration);
  const renderedBuffer = await offlineCtx.startRendering();

  // Extract frequency-like data from time-domain samples for visualization
  const channelData = renderedBuffer.getChannelData(0);
  const fps = 30;
  const totalFrames = Math.ceil(totalDuration * fps);
  const samplesPerFrame = Math.floor(channelData.length / totalFrames);

  // Record canvas as video
  const stream = canvas.captureStream(fps);

  // Create audio track from the buffer
  const playbackCtx = new AudioContext();
  const playbackSource = playbackCtx.createBufferSource();
  playbackSource.buffer = audioBuffer;
  const dest = playbackCtx.createMediaStreamDestination();
  playbackSource.connect(dest);

  // Merge audio track into the video stream
  for (const track of dest.stream.getAudioTracks()) {
    stream.addTrack(track);
  }

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
      ? "video/webm;codecs=vp8,opus"
      : "video/webm";

  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType.split(";")[0] }));
    };
  });

  recorder.start(1000);
  playbackSource.start(0, 0, totalDuration);

  // Render frames in real time (MediaRecorder captures from the live canvas)
  const startTime = performance.now();
  for (let frame = 0; frame < totalFrames; frame++) {
    const time = frame / fps;

    // Build a pseudo-frequency snapshot from time-domain amplitude
    const freqData = new Uint8Array(128);
    const sampleStart = frame * samplesPerFrame;
    const bucketSize = Math.floor(samplesPerFrame / 128);
    for (let b = 0; b < 128; b++) {
      let sum = 0;
      for (let s = 0; s < bucketSize; s++) {
        const idx = sampleStart + b * bucketSize + s;
        sum += idx < channelData.length ? Math.abs(channelData[idx]) : 0;
      }
      freqData[b] = Math.min(255, Math.floor((sum / bucketSize) * 512));
    }

    drawFrame(ctx, coverImg, format, title, showTitle, time, totalDuration, freqData, timings);

    if (onProgress) onProgress(Math.round((frame / totalFrames) * 100));

    // Wait until the real-time clock catches up so MediaRecorder gets each frame
    const targetTime = startTime + (frame + 1) * (1000 / fps);
    const now = performance.now();
    if (targetTime > now) {
      await new Promise((r) => setTimeout(r, targetTime - now));
    }
  }

  // Stop recording
  playbackSource.stop();
  recorder.stop();
  await playbackCtx.close();
  await audioCtx.close();

  return done;
}
