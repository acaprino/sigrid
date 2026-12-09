#!/usr/bin/env python3
"""Generate, select, and FFmpeg-master per-ambient ElevenLabs UI sound sets for Sigrid.

Outputs stay under the gitignored `sounds/` directory (never published in the npm package,
keeping compliance with the ElevenCreative Sound Effects terms in THIRD_PARTY.md).

Subcommands:
  prompts   Write a ready-to-paste ElevenCreative Flows prompt sheet (49 cues across 7 ambients).
  generate  Generate raw takes via ElevenLabs Sound Effects v3 (`ELEVENLABS_API_KEY` env var).
  master    Auto-score takes (rejecting sub-150 Hz mud), trim/shape/normalize with FFmpeg into
            48 kHz mono PCM WAVs at `sounds/ambients/<ambient>/<cue>.wav` (live in `npm run showcase`).
  status    Show coverage and acoustic metrics for raw takes and mastered WAVs.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import struct
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOUNDS_DIR = ROOT / "sounds"
RAW_DIR = SOUNDS_DIR / "elevenlabs" / "ambients"
MASTER_DIR = SOUNDS_DIR / "ambients"
MANIFEST_PATH = RAW_DIR / "manifest.json"
PICKS_PATH = RAW_DIR / "picks.json"
DEFAULT_PROMPTS_MD = SOUNDS_DIR / "elevenlabs-prompts.md"

ELEVENLABS_ENDPOINT = "https://api.elevenlabs.io/v1/sound-generation"
ELEVENLABS_MODEL = "eleven_text_to_sound_v3"
CUES = ("commit", "toggle", "delete", "reject", "undo", "detent", "cue")
AMBIENTS = ("neotokyo", "desk", "corporate", "warm", "focus", "editorial", "kinetic")

DRY_SUFFIX = "single isolated dry close-mic UI micro-sound, no reverb tail, no background noise, no speech, crisp clean transient"


@dataclass(frozen=True)
class CueMasterSpec:
    max_ms: int
    fade_ms: int
    highpass_hz: int
    peak_dbfs: float
    min_active_ms: int
    max_sub150_ratio: float


# Calibrated to the tight Codex reference envelope (70-300 ms, zero sub-bass rumble, balanced peak hierarchy).
CUE_MASTER: dict[str, CueMasterSpec] = {
    "commit": CueMasterSpec(max_ms=115, fade_ms=28, highpass_hz=160, peak_dbfs=-6.0, min_active_ms=20, max_sub150_ratio=0.40),
    "toggle": CueMasterSpec(max_ms=95, fade_ms=22, highpass_hz=180, peak_dbfs=-7.0, min_active_ms=15, max_sub150_ratio=0.35),
    "delete": CueMasterSpec(max_ms=135, fade_ms=34, highpass_hz=140, peak_dbfs=-8.0, min_active_ms=25, max_sub150_ratio=0.50),
    "reject": CueMasterSpec(max_ms=175, fade_ms=34, highpass_hz=150, peak_dbfs=-7.5, min_active_ms=45, max_sub150_ratio=0.50),
    "undo": CueMasterSpec(max_ms=155, fade_ms=34, highpass_hz=160, peak_dbfs=-7.5, min_active_ms=35, max_sub150_ratio=0.45),
    "detent": CueMasterSpec(max_ms=72, fade_ms=18, highpass_hz=200, peak_dbfs=-11.0, min_active_ms=8, max_sub150_ratio=0.35),
    "cue": CueMasterSpec(max_ms=290, fade_ms=60, highpass_hz=160, peak_dbfs=-7.0, min_active_ms=65, max_sub150_ratio=0.35),
}


@dataclass(frozen=True)
class AmbientSpec:
    label: str
    character: str
    lowpass_hz: int
    prompt_influence: float
    cues: dict[str, str]


AMBIENT_SPECS: dict[str, AmbientSpec] = {
    "neotokyo": AmbientSpec(
        label="Neo-Tokyo",
        character="Futuristic 2000s optical HUD glass, crisp micro-relay solenoid, translucent cyber-optic telemetry chime",
        lowpass_hz=9000,
        prompt_influence=0.68,
        cues={
            "commit": "Ultra-short crisp futuristic optical glass lock-on double tap, clean ascending fifth harmonic ping, subtle precision relay click",
            "toggle": "Tiny crisp cyber-optic micro-relay switch flick, sharp translucent glass snap with brief upward pitch glint",
            "delete": "Short clean downward filtered synth-glass purge sweep with damped mechanical latch release, tight low-mid drop",
            "reject": "Short subtle twin tactical HUD deny pulse, two tight muted glass-relay taps descending slightly in pitch, calm non-alarming",
            "undo": "Short crisp descending two-note optical glass rewind chime, clean reverse relay tick, delicate translucent decay",
            "detent": "Microscopic precision optical encoder notch tick, ultra-short 40ms crystalline relay step",
            "cue": "Clean delicate futuristic HUD telemetry notification chime, two pure glassy fifth harmonics, luminous calm ring",
        },
    ),
    "desk": AmbientSpec(
        label="Desk",
        character="Dry mechanical trading-workstation keyswitch, damped solid brass relay, anodized aluminum encoder",
        lowpass_hz=8500,
        prompt_influence=0.70,
        cues={
            "commit": "Crisp dry tactile mechanical Topre keyswitch actuation followed by a tiny damped brass latch confirm, punchy workstation feel",
            "toggle": "Sharp compact anodized aluminum toggle microswitch click, crisp dry mechanical snap",
            "delete": "Short firm mechanical desk latch release and damped downward aluminum thock, clean dry stop",
            "reject": "Two ultra-short dry muted mechanical stop taps, firm damped desk keyswitch double knock, low-mid restrained",
            "undo": "Quick dry mechanical spring-return backstep click with two subtle descending damped taps",
            "detent": "Tiny dry rotary aluminum encoder ratchet click, ultra-short 35ms precision mechanical tick",
            "cue": "Clean single damped brass desk ticker bell ping with crisp bright attack and short controlled decay",
        },
    ),
    "corporate": AmbientSpec(
        label="Corporate",
        character="Minimalist studio glass-ceramic tap, polished neutral acoustic pop (Codex studio baseline)",
        lowpass_hz=8200,
        prompt_influence=0.65,
        cues={
            "commit": "Polished minimalist modern app button confirm tap, warm glass-ceramic micro-pop with clean gentle upward harmonic settle",
            "toggle": "Crisp clean studio UI toggle switch click, delicate high-mid ceramic snap, ultra-tight and refined",
            "delete": "Short clean neutral downward soft ceramic drop pop, subtle damped release, non-harsh",
            "reject": "Short understated double caution tap, two warm muted midrange ceramic pulses, clear yet calm",
            "undo": "Clean minimalist two-note descending glass-wood return tap, gentle reassuring step back",
            "detent": "Microscopic soft matte glass detent tick, ultra-short 35ms pinpoint slider notch",
            "cue": "Refined modern desktop notification chime, two clear pure rounded harmonic notes rising a musical fifth",
        },
    ),
    "warm": AmbientSpec(
        label="Warm",
        character="Hand-turned rosewood marimba, smooth glazed ceramic pebble, buoyant organic pop",
        lowpass_hz=5600,
        prompt_influence=0.65,
        cues={
            "commit": "Warm organic rosewood marimba micro-pop, friendly buoyant rising wooden double tap, rounded liquid ceramic charm",
            "toggle": "Delicate smooth glazed ceramic pebble click with warm buoyant pitch lift, cozy tactile switch",
            "delete": "Soft hollow rosewood downward wooden pop, gentle rounded damped drop, never harsh",
            "reject": "Two gentle hollow woodblock micro-knocks stepping slightly down, warm friendly caution tap",
            "undo": "Warm soft two-note descending marimba curl back, reassuring rounded wooden interval",
            "detent": "Tiny smooth ceramic bead tap, ultra-short 40ms warm organic wooden tick",
            "cue": "Bright warm marimba and celesta notification chime, two cheerful rounded rising fifth notes with soft sparkle",
        },
    ),
    "focus": AmbientSpec(
        label="Focus",
        character="Matte studio-damped wool felt mallet on soft cedar wood, low-arousal ADHD-calm acoustic",
        lowpass_hz=2600,
        prompt_influence=0.68,
        cues={
            "commit": "Soft matte wool-felt mallet tap on warm cedar wood, calm gentle rising two-note muted wooden confirm, zero harsh highs",
            "toggle": "Quiet damped felt-padded wooden micro-click, soft velvety tactile switch, calm low-arousal",
            "delete": "Gentle muted low wooden drop tap damped by wool felt, soft calm release",
            "reject": "Two quiet soft felt-damped wooden thuds, calm muted double tap with zero startling treble",
            "undo": "Soft warm descending two-note felt-mallet wood return, quiet calm stepping back",
            "detent": "Subtle whisper-quiet damped wooden notch tick, ultra-short soft matte step",
            "cue": "Calm gentle warm muted wooden marimba bell ping, soft rising fifth interval, serene low-volume feel",
        },
    ),
    "editorial": AmbientSpec(
        label="Editorial",
        character="Archival cotton paper flick, brass fountain-pen cap click, muted chamber piano harmonic",
        lowpass_hz=4200,
        prompt_influence=0.68,
        cues={
            "commit": "Refined brass fountain-pen cap click paired with a quiet warm muted chamber piano harmonic note, cultured minimalist",
            "toggle": "Crisp light archival thick cotton paper corner flick, subtle tactile page-tab snap",
            "delete": "Soft short thick book page brush sweep downward with muted warm wooden settle",
            "reject": "Two quiet muted felt-hammer piano low-mid taps, restrained polite library caution",
            "undo": "Delicate quiet descending two-note chamber harp grace return, soft papery clarity",
            "detent": "Tiny refined graphite pencil nib tap on thick paper, ultra-short 35ms subtle mark",
            "cue": "Serene quiet brass-bookmark and soft celesta two-note fifth chime, warm library acoustics",
        },
    ),
    "kinetic": AmbientSpec(
        label="Kinetic",
        character="Precision mechanical stopwatch crown click, taut carbon-fiber snap, crisp lap-split chime",
        lowpass_hz=9200,
        prompt_influence=0.68,
        cues={
            "commit": "Snappy precision mechanical stopwatch pusher click with crisp athletic rising harmonic lock, taut decisive confirm",
            "toggle": "Taut carbon-fiber sport bezel switch snap, bright crisp instant mechanical click",
            "delete": "Crisp fast downward mechanical release snap with brief tight damped air drop",
            "reject": "Two punchy tight stopwatch fault taps, crisp dry double stop click, energetic yet controlled",
            "undo": "Quick crisp two-step mechanical watch crown rewind tick descending cleanly",
            "detent": "Sharp precision dive-watch bezel ratchet click, ultra-short 35ms taut metal notch",
            "cue": "Clean bright athletic stopwatch lap-split chime, two crisp ascending fifth harmonic pings",
        },
    ),
}


def full_prompt(ambient: str, cue: str) -> str:
    return f"{AMBIENT_SPECS[ambient].cues[cue]}, {DRY_SUFFIX}."


def selected_ambients(name: str | None) -> list[str]:
    if not name:
        return list(AMBIENTS)
    if name not in AMBIENT_SPECS:
        raise SystemExit(f"Unknown ambient '{name}'. Choose from: {', '.join(AMBIENTS)}")
    return [name]


def selected_cues(name: str | None) -> list[str]:
    if not name:
        return list(CUES)
    if name not in CUE_MASTER:
        raise SystemExit(f"Unknown cue '{name}'. Choose from: {', '.join(CUES)}")
    return [name]


def cmd_prompts(args: argparse.Namespace) -> None:
    ambients = selected_ambients(args.ambient)
    lines = [
        "# Sigrid Per-Ambient Sound Prompts (ElevenLabs Sound Effects v2)",
        "",
        "Model: `eleven_text_to_sound_v2` · Duration: `0.5s` (trimmed in FFmpeg to 70–290 ms Codex targets).",
        "Drop downloaded takes into `sounds/elevenlabs/ambients/<ambient>/<cue>-1.mp3` (up to `-4.mp3`), then run:",
        "",
        "```powershell",
        "python scripts/ambient-sounds.py master",
        "```",
        "",
    ]
    for ambient in ambients:
        spec = AMBIENT_SPECS[ambient]
        lines.extend([
            f"## {spec.label} (`{ambient}`)",
            "",
            f"- **Direction**: {spec.character}",
            f"- **Prompt influence**: `{spec.prompt_influence}` · **Master low-pass**: `{spec.lowpass_hz} Hz`",
            "",
            "| Cue | Target active / Peak | Prompt |",
            "|---|---|---|",
        ])
        for cue in CUES:
            m = CUE_MASTER[cue]
            lines.append(f"| `{cue}` | ≤{m.max_ms} ms · {m.peak_dbfs:.1f} dBFS | {full_prompt(ambient, cue)} |")
        lines.append("")

    out_path = Path(args.out) if args.out else DEFAULT_PROMPTS_MD
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {len(ambients) * len(CUES)} prompts to {out_path}")


def load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def call_elevenlabs(api_key: str, prompt: str, prompt_influence: float, duration_seconds: float = 0.5) -> tuple[bytes, str]:
    body = json.dumps({
        "text": prompt,
        "duration_seconds": duration_seconds,
        "prompt_influence": prompt_influence,
        "model_id": ELEVENLABS_MODEL,
    }).encode("utf-8")
    req = urllib.request.Request(
        f"{ELEVENLABS_ENDPOINT}?output_format=mp3_44100_128",
        data=body,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        req_id = resp.headers.get("request-id") or resp.headers.get("x-request-id") or ""
        return resp.read(), req_id


def cmd_generate(args: argparse.Namespace) -> None:
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise SystemExit(
            "ELEVENLABS_API_KEY is not set. Set it in your shell or run `python scripts/ambient-sounds.py prompts` "
            "for ElevenCreative Flows."
        )
    ambients = selected_ambients(args.ambient)
    cues = selected_cues(args.cue)
    manifest = load_json(MANIFEST_PATH)
    takes_meta = manifest.setdefault("takes", {})
    manifest["model_id"] = ELEVENLABS_MODEL

    generated = 0
    skipped = 0
    for ambient in ambients:
        spec = AMBIENT_SPECS[ambient]
        out_dir = RAW_DIR / ambient
        out_dir.mkdir(parents=True, exist_ok=True)
        for cue in cues:
            prompt = full_prompt(ambient, cue)
            duration = 0.7 if cue == "cue" else 0.5
            for take in range(1, args.takes + 1):
                target = out_dir / f"{cue}-{take}.mp3"
                key = f"{ambient}/{target.name}"
                if target.exists() and not args.force:
                    skipped += 1
                    continue
                print(f"Generating {key} ...", flush=True)
                try:
                    audio, req_id = call_elevenlabs(api_key, prompt, spec.prompt_influence, duration)
                except urllib.error.HTTPError as err:
                    detail = err.read().decode("utf-8", errors="replace")[:240]
                    raise SystemExit(f"ElevenLabs API error {err.code} on {key}: {detail}") from err
                target.write_bytes(audio)
                takes_meta[key] = {
                    "ambient": ambient,
                    "cue": cue,
                    "take": take,
                    "request_id": req_id,
                    "prompt": prompt,
                    "prompt_influence": spec.prompt_influence,
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                }
                save_json(MANIFEST_PATH, manifest)
                generated += 1
                if args.delay > 0:
                    time.sleep(args.delay)
    print(f"Done: {generated} generated, {skipped} skipped. Run `python scripts/ambient-sounds.py master` next.")


def run_ffmpeg(args: list[str]) -> None:
    proc = subprocess.run(["ffmpeg", "-y", "-v", "error", *args], capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {proc.stderr.strip()}")


def decode_mono_48k(src: Path) -> tuple[list[float], int]:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        run_ffmpeg(["-i", str(src), "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", str(tmp_path)])
        with wave.open(str(tmp_path), "rb") as wf:
            sr = wf.getframerate()
            nf = wf.getnframes()
            raw = wf.readframes(nf)
        ints = struct.unpack(f"<{nf}h", raw)
        return [s / 32768.0 for s in ints], sr
    finally:
        tmp_path.unlink(missing_ok=True)


def analyze_pcm(samples: list[float], sr: int) -> dict[str, float]:
    if not samples:
        return {"dur_ms": 0.0, "active_ms": 0.0, "peak_db": -99.0, "sub150_ratio": 1.0, "start_ms": 0.0}
    peak = max(abs(x) for x in samples)
    peak_db = 20.0 * math.log10(peak) if peak > 1e-9 else -99.0
    # Anchor onset on the first strong transient (>= 18% of peak), then walk back up to 15 ms
    # to the 3% threshold so faint pre-hit room noise never causes early trimming to miss the sound.
    strong_thr = peak * 0.18
    soft_thr = peak * 0.03
    strong_idx = [i for i, x in enumerate(samples) if abs(x) >= strong_thr]
    if not strong_idx:
        return {"dur_ms": len(samples) / sr * 1000.0, "active_ms": 0.0, "peak_db": peak_db, "sub150_ratio": 1.0, "start_ms": 0.0}
    start_i = strong_idx[0]
    max_back = max(0, start_i - int(sr * 0.015))
    while start_i > max_back and abs(samples[start_i - 1]) >= soft_thr:
        start_i -= 1
    tail_idx = [i for i in range(strong_idx[-1], len(samples)) if abs(samples[i]) >= soft_thr]
    end_i = tail_idx[-1] if tail_idx else strong_idx[-1]
    seg = samples[start_i : end_i + 1]
    # Single-pole low-pass at 150 Hz to measure sub-150 Hz mud energy ratio.
    rc = 1.0 / (2.0 * math.pi * 150.0)
    dt = 1.0 / sr
    alpha = dt / (rc + dt)
    lp = 0.0
    low_e = 0.0
    tot_e = 0.0
    for x in seg:
        lp = lp + alpha * (x - lp)
        low_e += lp * lp
        tot_e += x * x
    sub150 = (low_e / tot_e) if tot_e > 1e-12 else 1.0
    return {
        "dur_ms": len(samples) / sr * 1000.0,
        "active_ms": (end_i - start_i + 1) / sr * 1000.0,
        "peak_db": peak_db,
        "sub150_ratio": sub150,
        "start_ms": start_i / sr * 1000.0,
    }


def score_take(metrics: dict[str, float], spec: CueMasterSpec) -> float:
    if metrics["peak_db"] < -35.0 or metrics["active_ms"] < spec.min_active_ms:
        return -1000.0
    score = 100.0
    if metrics["sub150_ratio"] > spec.max_sub150_ratio:
        score -= (metrics["sub150_ratio"] - spec.max_sub150_ratio) * 180.0
    # Prefer takes whose natural body is close to (not wildly longer than) the cue target.
    over_ms = max(0.0, metrics["active_ms"] - spec.max_ms * 1.4)
    score -= min(40.0, over_ms * 0.12)
    # Prefer stronger clean signal-to-noise over near-silent room takes.
    if metrics["peak_db"] < -20.0:
        score -= (-20.0 - metrics["peak_db"]) * 1.5
    score -= metrics["sub150_ratio"] * 30.0
    return score


def find_takes(ambient: str, cue: str) -> list[Path]:
    folder = RAW_DIR / ambient
    if not folder.exists():
        return []
    pattern = re.compile(rf"^{re.escape(cue)}(?:-\d+)?\.(?:mp3|wav|flac|ogg)$", re.IGNORECASE)
    return sorted(p for p in folder.iterdir() if p.is_file() and pattern.match(p.name))


def master_one(src: Path, dst: Path, ambient: str, cue: str) -> dict[str, float]:
    cue_spec = CUE_MASTER[cue]
    amb_spec = AMBIENT_SPECS[ambient]
    samples, sr = decode_mono_48k(src)
    metrics = analyze_pcm(samples, sr)

    # Keep 2 ms pre-roll before transient start so the attack never clips.
    start_sec = max(0.0, (metrics["start_ms"] - 2.0) / 1000.0)
    natural_dur = max(cue_spec.min_active_ms + 15.0, metrics["active_ms"] + 12.0)
    dur_sec = min(cue_spec.max_ms, natural_dur) / 1000.0
    fade_sec = min(cue_spec.fade_ms / 1000.0, dur_sec * 0.45)
    fade_start = max(0.0, dur_sec - fade_sec)

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        shaped_path = Path(tmp.name)
    try:
        filt = (
            f"atrim=start={start_sec:.5f}:duration={dur_sec:.5f},"
            f"asetpts=PTS-STARTPTS,"
            f"highpass=f={cue_spec.highpass_hz}:poles=2,"
            f"lowpass=f={amb_spec.lowpass_hz}:poles=2,"
            f"afade=t=in:st=0:d=0.0015,"
            f"afade=t=out:st={fade_start:.5f}:d={fade_sec:.5f}"
        )
        run_ffmpeg(["-i", str(src), "-ac", "1", "-ar", "48000", "-af", filt, "-c:a", "pcm_s16le", str(shaped_path)])
        shaped_samples, _ = decode_mono_48k(shaped_path)
        shaped_metrics = analyze_pcm(shaped_samples, 48000)
        gain_db = cue_spec.peak_dbfs - shaped_metrics["peak_db"] if shaped_metrics["peak_db"] > -60.0 else 0.0
        dst.parent.mkdir(parents=True, exist_ok=True)
        run_ffmpeg([
            "-i", str(shaped_path),
            "-ac", "1", "-ar", "48000",
            "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.98:attack=1:release=10",
            "-c:a", "pcm_s16le",
            str(dst),
        ])
        final_samples, _ = decode_mono_48k(dst)
        return analyze_pcm(final_samples, 48000)
    finally:
        shaped_path.unlink(missing_ok=True)


def cmd_master(args: argparse.Namespace) -> None:
    ambients = selected_ambients(args.ambient)
    cues = selected_cues(args.cue)
    picks = load_json(PICKS_PATH)
    mastered = 0
    missing = 0
    for ambient in ambients:
        for cue in cues:
            takes = find_takes(ambient, cue)
            if not takes:
                missing += 1
                continue
            override = picks.get(f"{ambient}/{cue}")
            chosen: Path | None = None
            if override:
                base_dir = (RAW_DIR / ambient).resolve()
                cand = (base_dir / override).resolve()
                if cand.is_relative_to(base_dir) and cand.is_file():
                    chosen = cand
            if chosen is None:
                scored = []
                for take in takes:
                    pcm, sr = decode_mono_48k(take)
                    m = analyze_pcm(pcm, sr)
                    scored.append((score_take(m, CUE_MASTER[cue]), m, take))
                scored.sort(key=lambda item: item[0], reverse=True)
                chosen = scored[0][2]
            dst = MASTER_DIR / ambient / f"{cue}.wav"
            final = master_one(chosen, dst, ambient, cue)
            print(
                f"{ambient:10s} {cue:7s} <- {chosen.name:16s} "
                f"dur={final['dur_ms']:5.1f}ms peak={final['peak_db']:5.1f}dB sub150={final['sub150_ratio']*100:4.1f}%"
            )
            mastered += 1
    print(f"Mastered {mastered} WAVs into {MASTER_DIR} ({missing} cues without raw takes yet).")


def cmd_status(_args: argparse.Namespace) -> None:
    print(f"{'Ambient':11s} {'Raw takes':10s} {'Master WAVs':12s} Details")
    for ambient in AMBIENTS:
        raw_count = sum(1 for cue in CUES if find_takes(ambient, cue))
        wavs = [MASTER_DIR / ambient / f"{cue}.wav" for cue in CUES if (MASTER_DIR / ambient / f"{cue}.wav").exists()]
        ready = "LIVE in showcase" if len(wavs) == len(CUES) else f"{len(wavs)}/{len(CUES)} ready"
        print(f"{ambient:11s} {raw_count:2d}/7 cues   {len(wavs):2d}/7 WAVs     {ready}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Sigrid per-ambient ElevenLabs sound generator and FFmpeg masterer.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_prompts = sub.add_parser("prompts", help="Write the 49-cue ElevenCreative Flows prompt sheet")
    p_prompts.add_argument("--ambient", choices=AMBIENTS)
    p_prompts.add_argument("--out", help="Output Markdown path (default: sounds/elevenlabs-prompts.md)")
    p_prompts.set_defaults(func=cmd_prompts)

    p_gen = sub.add_parser("generate", help="Generate raw takes via ElevenLabs Sound Effects v2 API")
    p_gen.add_argument("--ambient", choices=AMBIENTS)
    p_gen.add_argument("--cue", choices=CUES)
    p_gen.add_argument("--takes", type=int, default=2, help="Takes per cue (default: 2)")
    p_gen.add_argument("--delay", type=float, default=0.35, help="Pause in seconds between API calls")
    p_gen.add_argument("--force", action="store_true", help="Overwrite existing take files")
    p_gen.set_defaults(func=cmd_generate)

    p_master = sub.add_parser("master", help="Score takes and master 48 kHz mono WAVs with FFmpeg")
    p_master.add_argument("--ambient", choices=AMBIENTS)
    p_master.add_argument("--cue", choices=CUES)
    p_master.set_defaults(func=cmd_master)

    p_status = sub.add_parser("status", help="Show raw and mastered coverage per ambient")
    p_status.set_defaults(func=cmd_status)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
