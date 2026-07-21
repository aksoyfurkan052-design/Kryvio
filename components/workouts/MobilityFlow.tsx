"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  LockKeyhole,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useOverlayViewport } from "@/components/ui/useOverlayViewport";
import type { Locale } from "@/lib/types";
import type { MobilitySession } from "@/lib/mobility";

const copy = {
  de: {
    eyebrow: "Mobility",
    begin: "Einheit starten",
    adaptive: "An Recovery angepasst",
    fixed: "Festes Warm-up",
    next: "Nächste Bewegung",
    complete: "Einheit abschließen",
    done: "Mobility abgeschlossen",
    doneBody: "Die Einheit wird in deinem Trainingsverlauf gespeichert.",
    upgrade: "Adaptive Mobility mit Pro",
    close: "Schließen",
    movements: "Bewegungen",
    seconds: "Sekunden",
  },
  en: {
    eyebrow: "Mobility",
    begin: "Start session",
    adaptive: "Adapted to recovery",
    fixed: "Fixed warm-up",
    next: "Next movement",
    complete: "Complete session",
    done: "Mobility complete",
    doneBody: "This session will be saved to your training history.",
    upgrade: "Adaptive mobility with Pro",
    close: "Close",
    movements: "movements",
    seconds: "seconds",
  },
  tr: {
    eyebrow: "Mobilite",
    begin: "Seansı başlat",
    adaptive: "Toparlanmaya uyarlandı",
    fixed: "Sabit ısınma",
    next: "Sonraki hareket",
    complete: "Seansı tamamla",
    done: "Mobilite tamamlandı",
    doneBody: "Bu seans antrenman geçmişine kaydedilecek.",
    upgrade: "Pro ile adaptif mobilite",
    close: "Kapat",
    movements: "hareket",
    seconds: "saniye",
  },
} as const;

export function MobilityBriefing({
  session,
  locale,
  onStart,
}: {
  session: MobilitySession;
  locale: Locale;
  onStart: () => void;
}) {
  const c = copy[locale];
  return (
    <section className="border-y border-white/[0.08] py-7">
      <div className="grid gap-6 lg:grid-cols-[1fr_.72fr] lg:items-end">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase text-white/30">
            <Sparkles className="h-4 w-4" />
            {c.eyebrow}
          </p>
          <h1 className="mt-4 text-4xl font-semibold sm:text-6xl">
            {session.name[locale]}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/44">
            {session.reason[locale]}
          </p>
        </div>
        <div className="border-y border-white/[0.08] py-4">
          <p className="text-xs font-semibold uppercase text-white/28">
            {session.adaptive ? c.adaptive : c.fixed}
          </p>
          <p className="metric-number mt-2 text-4xl font-medium">
            {session.durationMin}
            <span className="ml-2 text-sm text-white/34">min</span>
          </p>
          <p className="mt-2 text-xs text-white/34">
            {session.moves.length} {c.movements}
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Button size="lg" onClick={onStart}>
          {c.begin}
          <ArrowRight className="h-4 w-4" />
        </Button>
        {!session.adaptive && (
          <Button href="/premium" variant="ghost">
            <LockKeyhole className="h-4 w-4" />
            {c.upgrade}
          </Button>
        )}
      </div>
    </section>
  );
}

export function MobilityFlow({
  open,
  session,
  locale,
  onClose,
  onComplete,
}: {
  open: boolean;
  session: MobilitySession;
  locale: Locale;
  onClose: () => void;
  onComplete: () => void;
}) {
  const viewportHeight = useOverlayViewport(open);
  const c = copy[locale];
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(session.moves[0]?.seconds ?? 0);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const current = session.moves[index];

  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setRemaining(session.moves[0]?.seconds ?? 0);
    setRunning(true);
    setFinished(false);
  }, [open, session]);

  useEffect(() => {
    if (!open || !running || finished || remaining <= 0) return;
    const timer = window.setTimeout(
      () => setRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [finished, open, remaining, running]);

  useEffect(() => {
    if (!open || finished || remaining > 0) return;
    if (index < session.moves.length - 1) {
      const nextIndex = index + 1;
      setIndex(nextIndex);
      setRemaining(session.moves[nextIndex].seconds);
    } else setFinished(true);
  }, [finished, index, open, remaining, session.moves]);

  if (!open) return null;
  const next = () => {
    if (index >= session.moves.length - 1) {
      setFinished(true);
      return;
    }
    const nextIndex = index + 1;
    setIndex(nextIndex);
    setRemaining(session.moves[nextIndex].seconds);
    setRunning(true);
  };
  const finish = () => {
    onComplete();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[1300] flex min-h-0 flex-col bg-[#08090b] text-white"
      style={viewportHeight ? { height: viewportHeight } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={session.name[locale]}
    >
      <header className="safe-top flex shrink-0 items-center justify-between border-b border-white/[0.08] px-4 pb-4 pt-4 sm:px-6">
        <button
          onClick={onClose}
          className="grid h-10 w-10 place-items-center rounded-lg text-white/45 hover:bg-white/[0.06]"
          aria-label={c.close}
        >
          <X className="h-5 w-5" />
        </button>
        <p className="text-xs font-semibold uppercase text-white/35">
          {c.eyebrow} · {Math.min(index + 1, session.moves.length)}/
          {session.moves.length}
        </p>
        <span className="w-10" />
      </header>
      <main className="mobile-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-8 sm:px-6">
        {!finished && current ? (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center text-center">
            <p className="text-xs font-semibold uppercase text-white/30">
              {session.adaptive ? c.adaptive : c.fixed}
            </p>
            <h1 className="mt-5 text-4xl font-semibold sm:text-6xl">
              {current.name[locale]}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-white/44">
              {current.cue[locale]}
            </p>
            <p className="metric-number mt-10 text-8xl font-medium sm:text-9xl">
              {remaining}
            </p>
            <p className="mt-2 text-xs font-semibold uppercase text-white/28">
            {c.seconds}
            </p>
            <div className="mx-auto mt-8 flex gap-2">
              <button
                onClick={() => setRunning((value) => !value)}
                className="grid h-12 w-12 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.04]"
                aria-label={running ? "Pause" : "Play"}
              >
                {running ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </button>
              <button
                onClick={() => setRemaining(current.seconds)}
                className="grid h-12 w-12 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.04]"
                aria-label="Reset"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-core-green text-black">
              <Check className="h-7 w-7" />
            </span>
            <h1 className="mt-6 text-4xl font-semibold sm:text-5xl">
              {c.done}
            </h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-white/44">
              {c.doneBody}
            </p>
          </div>
        )}
      </main>
      <footer className="safe-bottom shrink-0 border-t border-white/[0.08] bg-[#08090b] px-4 pb-4 pt-3 sm:px-6">
        <div className="mx-auto flex max-w-2xl gap-2">
          {!finished && index > 0 && (
            <Button
              variant="ghost"
              onClick={() => {
                const previous = index - 1;
                setIndex(previous);
                setRemaining(session.moves[previous].seconds);
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
          <Button className="flex-1" onClick={finished ? finish : next}>
            {finished
              ? c.complete
              : index === session.moves.length - 1
                ? c.complete
                : c.next}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </footer>
    </div>
  );
}
