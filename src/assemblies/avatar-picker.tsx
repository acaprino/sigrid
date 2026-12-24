// Choose and confirm a generated portrait from a name and a variant.
"use client";

/**
 * @author: @dorianbaffier
 * @description: Avatar Picker
 * @version: 2.0.0
 * @date: 2026-10-14
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { createFace, describeFace, MorphingFace, round2, useAvatarDuration } from "../components/generated-avatar";
import { captureSwipe, usePinchCancel } from "../internal/gesture-target";
import { ArrowRight, Refresh } from "../internal/chrome-glyphs";
import { useWords } from "../words";
import { MOTION_SPRING } from "../internal/motion";
import { Button } from "../primitives/button";
import { Input } from "../primitives/input";
import {
  type AnimationPlaybackControls,
  animate,
  LayoutGroup,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "../lib/utils";

export interface AvatarValue {
  /** The name the faces are generated from. */
  displayName: string;
  /** Which face for that name. Any integer works; each one is a new face. */
  variant: number;
}

export interface AvatarPickerProps {
  /** Controlled value. */
  value?: AvatarValue;
  /** Initial value when uncontrolled. */
  defaultValue?: Partial<AvatarValue>;
  /** Called when the name changes or a face lands. */
  onChange?: (
    value: AvatarValue & { seed: string; description: string }
  ) => void;
  /** Called by the submit button. */
  onComplete?: (value: AvatarValue & { seed: string }) => void;
  /** Form field name; a hidden input carries the avatar seed. */
  name?: string;
  title?: string;
  description?: string;
  submitLabel?: string;
  className?: string;
}

const SLOT_COUNT = 5;
const COIN = 128;
const BEZEL = 176;
const TICKS = 60;
// One face per half turn. Dragging the coin its own width turns it half a turn.
const DEG_PER_PX = 180 / COIN;
const MAX_FLICK_STEPS = 10;
const TAP_SLOP = 4;
const MIN_NAME = 2;

/** The seed string for a name and variant; feed it to `createFace`. */
export function avatarSeed(displayName: string, variant: number) {
  return `${displayName.trim().toLowerCase()}:${variant}`;
}

const pad3 = (v: number) => String(((v % 1000) + 1000) % 1000).padStart(3, "0");

// Bezel tick marks, rounded so server and client markup match.
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = (i / TICKS) * Math.PI * 2;
  const long = i % 5 === 0;
  const r1 = BEZEL / 2 - 3;
  const r0 = r1 - (long ? 7 : 4);
  const c = BEZEL / 2;
  return {
    key: i,
    long,
    x1: round2(c + Math.sin(a) * r0),
    y1: round2(c - Math.cos(a) * r0),
    x2: round2(c + Math.sin(a) * r1),
    y2: round2(c - Math.cos(a) * r1),
  };
});

function useInView(ref: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    let onScreen = false;
    const update = () => setActive(onScreen && !document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting);
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref]);
  return active;
}

/** Eyes follow the pointer when the avatar is visible and motion is enabled. */
function usePointerGaze(
  coinRef: RefObject<HTMLDivElement | null>,
  active: boolean
) {
  const duration = useAvatarDuration();
  const reduceMotion = duration === 0;
  const x = useSpring(0, MOTION_SPRING);
  const y = useSpring(0, MOTION_SPRING);

  useEffect(() => {
    if (!active || reduceMotion) {
      return;
    }
    const onMove = (e: globalThis.PointerEvent) => {
      const el = coinRef.current;
      if (!el) {
        return;
      }
      const box = el.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, dist / 220);
      x.set((dx / dist) * reach * 1.8);
      y.set((dy / dist) * reach * 1.3);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
    };
  }, [active, reduceMotion, coinRef, x, y]);

  return { look: { x, y } };
}

interface CoinProps {
  layoutId: string;
  seed: string;
  angle: MotionValue<number>;
  spinning: boolean;
  label: string;
  look: { x: MotionValue<number>; y: MotionValue<number> };
  coinRef: RefObject<HTMLDivElement | null>;
  onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (e: PointerEvent<HTMLDivElement>) => void;
}

/**
 * The preview is a coin with real thickness: a stack of discs in 3D. It turns
 * around its vertical axis and swaps faces as it passes edge-on, so a spin
 * reads like a slot reel without any crossfade.
 */
function Coin({
  layoutId,
  seed,
  angle,
  spinning,
  label,
  look,
  coinRef,
  ...handlers
}: CoinProps) {
  const duration = useAvatarDuration();
  // Fold the running angle into -90..90 so the front always faces us.
  const tilt = useTransform(angle, (a) => a - 180 * Math.round(a / 180));
  const transform = useTransform(tilt, (t) => `rotateY(${round2(t)}deg)`);
  const shade = useTransform(tilt, (t) => round2((Math.abs(t) / 90) * 0.35));

  return (
    <motion.div
      className="relative z-10 cursor-grab touch-pan-y touch-pinch-zoom select-none rounded-full active:cursor-grabbing"
      layoutId={layoutId}
      ref={coinRef}
      style={{ width: COIN, height: COIN, perspective: 600 }}
      transition={{ duration, ease: "easeOut" }}
      {...handlers}
    >
      <motion.div
        aria-label={label}
        className="relative h-full w-full"
        role="img"
        style={{ transform, transformStyle: "preserve-3d" }}
      >
        {[6, 5, 4, 3, 2, 1].map((z) => (
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-line"
            key={z}
            style={{ transform: `translateZ(-${z}px)` }}
          />
        ))}
        <div className="absolute inset-0 overflow-hidden rounded-full ring-1 ring-line ring-inset">
          <MorphingFace
            look={look}
            morph={!spinning}
            seed={seed}
          />
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-ink"
            style={{ opacity: shade }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

function useSpinner(onLand: (steps: number) => void) {
  const angle = useMotionValue(0);
  const [step, setStep] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const stepRef = useRef(0);
  const onLandRef = useRef(onLand);
  onLandRef.current = onLand;

  useMotionValueEvent(angle, "change", (a) => {
    const s = Math.round(a / 180);
    if (s !== stepRef.current) {
      stepRef.current = s;
      setStep(s);
    }
  });

  const land = useCallback(() => {
    controls.current = null;
    const s = Math.round(angle.get() / 180);
    angle.jump(0);
    stepRef.current = 0;
    setStep(0);
    setSpinning(false);
    if (s !== 0) {
      onLandRef.current(s);
    }
  }, [angle]);

  const stop = useCallback(() => {
    controls.current?.stop();
    controls.current = null;
  }, []);

  const spinTo = useCallback(
    (
      steps: number,
      transition: { stiffness: number; damping: number; velocity: number }
    ) => {
      stop();
      setSpinning(true);
      controls.current = animate(angle, steps * 180, {
        type: "spring",
        ...transition,
        restDelta: 0.5,
        restSpeed: 4,
        onComplete: land,
      });
    },
    [angle, land, stop]
  );

  const jumpBy = useCallback(
    (steps: number) => {
      stop();
      angle.jump(steps * 180);
      land();
    },
    [angle, land, stop]
  );

  useEffect(() => stop, [stop]);
  return { angle, step, spinning, setSpinning, spinTo, jumpBy, stop, land };
}

type Spinner = ReturnType<typeof useSpinner>;

interface DragState {
  id: number;
  x: number;
  start: number;
  moved: boolean;
  samples: { x: number; t: number }[];
}

function releaseTarget(d: DragState, current: number, x: number, t: number) {
  const first = d.samples[0] ?? { x, t };
  const dt = Math.max(16, t - first.t) / 1000;
  const velocity = ((x - first.x) / dt) * DEG_PER_PX;
  const start = Math.round(d.start / 180);
  const projected = Math.round((current + velocity * 0.28) / 180);
  const target = Math.max(
    start - MAX_FLICK_STEPS,
    Math.min(start + MAX_FLICK_STEPS, projected)
  );
  return { target, velocity };
}

/** Drag the coin sideways to turn it; let go and it coasts with momentum. */
function useDragSpin(spinner: Spinner, reduceMotion: boolean | null) {
  const drag = useRef<DragState | null>(null);
  const watchPinch = usePinchCancel();

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.isPrimary === false) {
      return;
    }
    spinner.stop();
    spinner.setSpinning(true);
    watchPinch(e, () => {
      const held = drag.current;
      if (!held) return;
      drag.current = null;
      spinner.jumpBy(Math.round(held.start / 180));
    });
    captureSwipe(e.currentTarget, e.pointerId);
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      start: spinner.angle.get(),
      moved: false,
      samples: [{ x: e.clientX, t: e.timeStamp }],
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      return;
    }
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > TAP_SLOP) {
      d.moved = true;
    }
    spinner.angle.set(d.start + dx * DEG_PER_PX);
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 6) {
      d.samples.shift();
    }
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      return;
    }
    drag.current = null;
    const current = spinner.angle.get();
    // A tap turns to the next face; a drag coasts on its release speed.
    const { target, velocity } = d.moved
      ? releaseTarget(d, current, e.clientX, e.timeStamp)
      : { target: Math.round(current / 180) + 1, velocity: 900 };
    if (reduceMotion) {
      spinner.jumpBy(target);
    } else {
      spinner.spinTo(target, { ...MOTION_SPRING, velocity });
    }
  };

  // The browser took the gesture (a vertical scroll that started on the
  // coin): settle on the nearest face instead of treating it as a tap.
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      return;
    }
    drag.current = null;
    const target = Math.round(spinner.angle.get() / 180);
    if (reduceMotion) {
      spinner.jumpBy(target);
    } else {
      spinner.spinTo(target, { ...MOTION_SPRING, velocity: 0 });
    }
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture: onPointerCancel };
}

/**
 * Onboarding avatar picker. Faces are generated from the display name, morph
 * live as it is typed, and can be spun like a coin: drag or flick it sideways,
 * tap it, or press shuffle. Five slots keep options to compare; picking one
 * flies it into the preview and sends the previous face back to its slot.
 */
export function AvatarPicker({
  value,
  defaultValue,
  onChange,
  onComplete,
  name,
  title,
  description,
  submitLabel,
  className,
}: AvatarPickerProps) {
  const words = useWords().avatarPicker;
  const uid = useId();
  const duration = useAvatarDuration();
  const reduceMotion = duration === 0;
  const startVariant = value?.variant ?? defaultValue?.variant ?? 0;
  const [internalName, setInternalName] = useState(
    defaultValue?.displayName ?? ""
  );
  const [slots, setSlots] = useState(() =>
    Array.from({ length: SLOT_COUNT }, (_, i) => startVariant + i * 7)
  );
  const [selected, setSelected] = useState(0);
  const [focusIndex, setFocusIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const coinRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const displayName = value?.displayName ?? internalName;
  const variant = value?.variant ?? slots[selected] ?? 0;
  const latest = useRef({ displayName, variant, selected });
  latest.current = { displayName, variant, selected };

  // Keep the selected slot in step with a controlled variant.
  const controlledVariant = value?.variant;
  useEffect(() => {
    if (controlledVariant === undefined) {
      return;
    }
    setSlots((prev) =>
      prev[selected] === controlledVariant
        ? prev
        : prev.map((v, i) => (i === selected ? controlledVariant : v))
    );
  }, [controlledVariant, selected]);

  const emit = (next: AvatarValue, announce: boolean) => {
    const seed = avatarSeed(next.displayName, next.variant);
    const face = createFace(seed);
    const said = describeFace(face, words);
    onChange?.({ ...next, seed, description: said });
    if (announce) {
      setAnnouncement(words.selected(said));
    }
  };

  const spinner = useSpinner((steps) => {
    const {
      displayName: current,
      variant: from,
      selected: slot,
    } = latest.current;
    const next = from + steps;
    setSlots((prev) => prev.map((v, i) => (i === slot ? next : v)));
    emit({ displayName: current, variant: next }, true);
  });
  const dragHandlers = useDragSpin(spinner, reduceMotion);
  const active = useInView(rootRef);
  const { look } = usePointerGaze(coinRef, active);

  const shownVariant = variant + spinner.step;
  const seed = avatarSeed(displayName, shownVariant);

  const shuffle = () => {
    const current = Math.round(spinner.angle.get() / 180);
    const steps = 5 + Math.floor(Math.random() * 4);
    if (reduceMotion) {
      spinner.jumpBy(current + steps);
      return;
    }
    spinner.spinTo(current + steps, {
      ...MOTION_SPRING,
      velocity: steps * 180 * 1.6,
    });
  };

  const choose = (index: number) => {
    if (index === selected) {
      return;
    }
    if (spinner.spinning) {
      spinner.stop();
      spinner.land();
    }
    setSelected(index);
    setFocusIndex(index);
    emit(
      { displayName: latest.current.displayName, variant: slots[index] ?? 0 },
      true
    );
  };

  const onSlotKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: focusIndex + 1,
      ArrowDown: focusIndex + 1,
      ArrowLeft: focusIndex - 1,
      ArrowUp: focusIndex - 1,
      Home: 0,
      End: SLOT_COUNT - 1,
    };
    const target = moves[e.key];
    if (target === undefined) {
      return;
    }
    e.preventDefault();
    const next = (target + SLOT_COUNT) % SLOT_COUNT;
    setFocusIndex(next);
    slotRefs.current[next]?.focus();
  };

  const setName = (next: string) => {
    if (value === undefined) {
      setInternalName(next);
    }
    emit({ displayName: next, variant }, false);
  };

  const nameOk = displayName.trim().length >= MIN_NAME;
  const bezelRotate = useTransform(
    spinner.angle,
    (a) => `rotate(${round2(a / 15)}deg)`
  );
  const diceRotate = useTransform(
    spinner.angle,
    (a) => `rotate(${round2(a / 4)}deg)`
  );

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <div data-slot="avatar-picker"
        className={cn(
          "mx-auto w-full max-w-sm rounded-lg bg-raised p-6 text-ink shadow-xs",
          className
        )}
        ref={rootRef}
      >
        <div className="space-y-1">
          <h2 className="font-semibold text-base">{title ?? words.title}</h2>
          <p className="text-sm text-ink-mute">
            {description ?? words.hint}
          </p>
        </div>

        <LayoutGroup id={uid}>
          <div className="mt-6 flex flex-col items-center">
            <div
              className="relative grid place-items-center"
              style={{ width: BEZEL, height: BEZEL }}
            >
              <motion.svg
                aria-hidden="true"
                className="absolute inset-0 text-line"
                style={{ transform: bezelRotate }}
                viewBox={`0 0 ${BEZEL} ${BEZEL}`}
              >
                {TICK_LINES.map((t) => (
                  <line
                    key={t.key}
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeOpacity={t.long ? 1 : 0.6}
                    strokeWidth={t.long ? 1.5 : 1}
                    x1={t.x1}
                    x2={t.x2}
                    y1={t.y1}
                    y2={t.y2}
                  />
                ))}
              </motion.svg>
              {/* Fixed index mark the bezel turns under. */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 mx-auto h-3 w-0.5 rounded-full bg-ink"
              />
              <Coin
                angle={spinner.angle}
                    coinRef={coinRef}
                key={selected}
                label={words.selected(describeFace(createFace(seed), words))}
                layoutId={`face-${selected}`}
                look={look}
                seed={seed}
                spinning={spinner.spinning}
                {...dragHandlers}
              />
            </div>

            <div className="mt-2 flex items-baseline gap-2 text-xs">
              <span className="max-w-44 truncate font-medium">
                {displayName.trim() || words.anonymous}
              </span>
              <span className="font-mono text-ink-mute tabular-nums">
                {words.number(pad3(shownVariant))}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <div
              aria-label={words.options}
              className="flex flex-wrap gap-1"
              role="toolbar"
            >
              {slots.map((slotVariant, i) => {
                const isSelected = i === selected;
                const slotSeed = avatarSeed(displayName, slotVariant);
                return (
                  <button
                    aria-label={words.option(i + 1, describeFace(createFace(slotSeed), words))}
                    aria-pressed={isSelected}
                    className="group/slot relative size-10 touch-manipulation rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
                    // biome-ignore lint/suspicious/noArrayIndexKey: slots are fixed positions.
                    key={i}
                    onClick={() => choose(i)}
                    onFocus={() => setFocusIndex(i)}
                    onKeyDown={onSlotKeyDown}
                    ref={(el) => {
                      slotRefs.current[i] = el;
                    }}
                    tabIndex={i === focusIndex ? 0 : -1}
                    type="button"
                  >
                    {/* The socket stays put; the face flies in and out of it. */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-0 rounded-full border [[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)",
                        isSelected
                          ? "border-line border-dashed bg-paper-2"
                          : "border-transparent"
                      )}
                    />
                    {isSelected ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 m-auto size-1.5 rounded-full bg-ink-mute"
                      />
                    ) : (
                      <motion.span
                        className="absolute inset-0 overflow-hidden rounded-full ring-1 ring-line ring-inset group-hover/slot:ring-accent-mark"
                        layoutId={`face-${i}`}
                        transition={{ duration, ease: "easeOut" }}
                      >
                        <MorphingFace seed={slotSeed} />
                      </motion.span>
                    )}
                  </button>
                );
              })}
            </div>

            <Button variant="outline" size="icon" aria-label={words.shuffle}
              onClick={shuffle}
              title={words.shuffle}
              type="button"
            >
              <motion.span
                className="grid place-items-center"
                style={{ transform: diceRotate }}
              >
                <Refresh aria-hidden="true" className="size-4" />
              </motion.span>
            </Button>
          </div>
        </LayoutGroup>

        <div className="mt-6 space-y-2">
          <label
            className="block font-medium text-sm"
            htmlFor={`${uid}-display-name`}
          >
            {words.name}
          </label>
          <Input
            autoComplete="name"
            id={`${uid}-display-name`}
            maxLength={32}
            onChange={(e) => setName(e.target.value)}
            placeholder={words.name}
            spellCheck={false}
            type="text"
            value={displayName}
          />
        </div>

        {name ? (
          <input
            name={name}
            type="hidden"
            value={avatarSeed(displayName, variant)}
          />
        ) : null}

        <Button className="mt-4 w-full"
          disabled={!nameOk}
          onClick={() =>
            onComplete?.({
              displayName: displayName.trim(),
              variant,
              seed: avatarSeed(displayName, variant),
            })
          }
          type="button"
        >
          {submitLabel ?? words.confirm}
          <ArrowRight
            aria-hidden="true"
            className="size-4 rtl:-scale-x-100"
          />
        </Button>

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>
    </MotionConfig>
  );
}
