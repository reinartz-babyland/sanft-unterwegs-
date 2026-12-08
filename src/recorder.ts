import { useCallback, useEffect, useRef, useState } from 'react';
import { requestMotionAccess, subscribeMotion, type MotionSample } from './motion';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { BUCKET_MS, BUCKETS_PER_SEC, type Bucket } from './analysis';

const KEEP_AWAKE_TAG = 'messung';
const RMS_WINDOW_BUCKETS = 2 * BUCKETS_PER_SEC; // gleitendes 2-Sekunden-Fenster
const GRAVITY_SMOOTHING = 0.92; // Tiefpass zur Schätzung der Schwerkraftrichtung

export type RecorderState = 'idle' | 'countdown' | 'recording' | 'done';

type Acc = { x: number; y: number; z: number };

/**
 * Nimmt Erschütterungen über den Bewegungssensor auf und verdichtet sie zu 250-ms-Messpunkten.
 */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>('idle');
  const [countdown, setCountdown] = useState(0);
  const [tick, setTick] = useState(0);
  const buckets = useRef<Bucket[]>([]);
  const durationLimit = useRef<number | null>(null);
  const startedAt = useRef(0);

  // Laufender Messpunkt
  const cur = useRef({ lo: 0, hi: 0, sumSq: 0, n: 0, peak: 0 });
  const gravity = useRef<Acc | null>(null);
  const rollingSq = useRef<number[]>([]);

  const unsubscribe = useRef<(() => void) | null>(null);
  const flushTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const onMotion = useCallback((m: MotionSample) => {
    const g = m.accG;
    if (!g) return;
    // Schwerkraftrichtung per Tiefpass schätzen
    const prev = gravity.current ?? { x: g.x, y: g.y, z: g.z };
    const a = GRAVITY_SMOOTHING;
    const grav = {
      x: a * prev.x + (1 - a) * g.x,
      y: a * prev.y + (1 - a) * g.y,
      z: a * prev.z + (1 - a) * g.z,
    };
    gravity.current = grav;

    // Reine Bewegungsbeschleunigung (ohne Schwerkraft). Auf iOS liefert der Sensor sie direkt,
    // sonst (z. B. manche Browser) per Hochpass berechnet.
    const lin: Acc = m.acc ?? { x: g.x - grav.x, y: g.y - grav.y, z: g.z - grav.z };
    if (!Number.isFinite(lin.x) || !Number.isFinite(lin.y) || !Number.isFinite(lin.z)) return;

    const mag = Math.sqrt(lin.x * lin.x + lin.y * lin.y + lin.z * lin.z);
    const gLen = Math.sqrt(grav.x * grav.x + grav.y * grav.y + grav.z * grav.z) || 1;
    // Vertikaler Anteil (in Richtung Schwerkraft) für die Seismograph-Linie
    const vertical = -(lin.x * grav.x + lin.y * grav.y + lin.z * grav.z) / gLen;

    const c = cur.current;
    if (c.n === 0) {
      c.lo = vertical;
      c.hi = vertical;
    } else {
      if (vertical < c.lo) c.lo = vertical;
      if (vertical > c.hi) c.hi = vertical;
    }
    c.sumSq += mag * mag;
    c.n += 1;
    if (mag > c.peak) c.peak = mag;
  }, []);

  const cleanup = useCallback(() => {
    unsubscribe.current?.();
    unsubscribe.current = null;
    if (flushTimer.current) clearInterval(flushTimer.current);
    flushTimer.current = null;
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    countdownTimer.current = null;
    deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
  }, []);

  const stop = useCallback(() => {
    cleanup();
    setState(buckets.current.length > 0 ? 'done' : 'idle');
  }, [cleanup]);

  const flush = useCallback(() => {
    const c = cur.current;
    const ms = c.n > 0 ? c.sumSq / c.n : 0;
    const win = rollingSq.current;
    win.push(ms);
    if (win.length > RMS_WINDOW_BUCKETS) win.shift();
    const rms = Math.sqrt(win.reduce((s, v) => s + v, 0) / win.length);
    buckets.current.push({
      lo: round(c.n > 0 ? c.lo : 0),
      hi: round(c.n > 0 ? c.hi : 0),
      rms: round(rms),
      peak: round(c.peak),
    });
    cur.current = { lo: 0, hi: 0, sumSq: 0, n: 0, peak: 0 };
    setTick((t) => t + 1);

    const limit = durationLimit.current;
    if (limit != null && buckets.current.length >= limit * BUCKETS_PER_SEC) stop();
  }, [stop]);

  const beginRecording = useCallback(() => {
    buckets.current = [];
    rollingSq.current = [];
    cur.current = { lo: 0, hi: 0, sumSq: 0, n: 0, peak: 0 };
    startedAt.current = Date.now();
    setState('recording');
    flushTimer.current = setInterval(flush, BUCKET_MS);
  }, [flush]);

  /** Fragt (falls nötig) die Bewegungsfreigabe an. Im Browser muss das direkt nach einem Tipp passieren. */
  const ensurePermission = useCallback(() => requestMotionAccess(), []);

  /**
   * Startet eine Messung.
   * @param limitSec  automatisches Ende (z. B. 120 oder 300 Sekunden), null = unbegrenzt
   * @param countdownSec  Zeit zum Hinlegen des Handys, bevor die Messung beginnt
   */
  const start = useCallback(
    async (limitSec: number | null, countdownSec: number): Promise<string | null> => {
      const problem = await ensurePermission();
      if (problem) return problem;

      cleanup();
      durationLimit.current = limitSec;
      gravity.current = null;
      buckets.current = [];
      unsubscribe.current = subscribeMotion(onMotion);
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});

      if (countdownSec <= 0) {
        beginRecording();
        return null;
      }
      setCountdown(countdownSec);
      setState('countdown');
      let left = countdownSec;
      countdownTimer.current = setInterval(() => {
        left -= 1;
        setCountdown(left);
        if (left <= 0) {
          if (countdownTimer.current) clearInterval(countdownTimer.current);
          countdownTimer.current = null;
          beginRecording();
        }
      }, 1000);
      return null;
    },
    [beginRecording, cleanup, ensurePermission, onMotion],
  );

  const skipCountdown = useCallback(() => {
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    countdownTimer.current = null;
    beginRecording();
  }, [beginRecording]);

  const reset = useCallback(() => {
    cleanup();
    buckets.current = [];
    setState('idle');
  }, [cleanup]);

  useEffect(() => cleanup, [cleanup]);

  return {
    state,
    countdown,
    buckets: buckets.current,
    tick,
    startedAt: startedAt.current,
    limitSec: durationLimit.current,
    start,
    stop,
    skipCountdown,
    reset,
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
