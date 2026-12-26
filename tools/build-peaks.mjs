#!/usr/bin/env node
// Precomputes the Noted waveform: the loudest sample in each of 400 equal
// slices of a track, 0 to 100. Only these numbers ship, never the audio.
// The track is KMBZ (Heartless), my own release from 2024.
//   node tools/build-peaks.mjs <audio file>
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { root } from "./lib.mjs";
const src = process.argv[2];
if (!src) { console.error("usage: node tools/build-peaks.mjs <audio file>"); process.exit(1); }
const RATE = 11025, N = 400;
const r = spawnSync("ffmpeg", ["-v", "error", "-i", src, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
if (r.status) { console.error(String(r.stderr)); process.exit(1); }
const pcm = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~3)));
const peaks = Array.from({ length: N }, (_, i) => { let m = 0; for (let k = Math.floor((i * pcm.length) / N), e = Math.floor(((i + 1) * pcm.length) / N); k < e; k++) { const a = Math.abs(pcm[k]); if (a > m) m = a; } return m; });
const top = Math.max(...peaks);
const out = { title: "KMBZ (Heartless)", duration: +(pcm.length / RATE).toFixed(1), peaks: peaks.map((p) => Math.round((p / top) * 100)) };
writeFileSync(path.join(root, "assets/data/noted-peaks.json"), JSON.stringify(out));
console.log(out.duration, out.peaks.join(" "));
