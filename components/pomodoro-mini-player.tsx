"use client";

import { Check, Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePomodoroStore } from "@/store/use-pomodoro-store";

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${secs}`;
}

export function PomodoroMiniPlayer() {
  const activeTitle = usePomodoroStore((state) => state.activeMilestoneTitle);
  const activeId = usePomodoroStore((state) => state.activeMilestoneId);
  const isRunning = usePomodoroStore((state) => state.isRunning);
  const secondsRemaining = usePomodoroStore((state) => state.secondsRemaining);
  const mode = usePomodoroStore((state) => state.mode);
  const lastCompletedAt = usePomodoroStore((state) => state.lastCompletedAt);
  const toggleRunning = usePomodoroStore((state) => state.toggleRunning);
  const resetTimer = usePomodoroStore((state) => state.resetTimer);
  const markCycleHandled = usePomodoroStore((state) => state.markCycleHandled);

  return (
    <div className="flex min-h-14 items-center gap-3 rounded-2xl border border-sage-100 bg-linen px-3 py-2 shadow-soft">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
        <Timer size={18} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-sage-600">
          {mode === "focus" ? "Focus" : "Break"} · {formatTime(secondsRemaining)}
        </p>
        <p className="max-w-44 truncate text-sm text-foreground">
          {activeTitle ?? "No active milestone"}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button
          aria-label={isRunning ? "Pause timer" : "Start timer"}
          disabled={!activeId}
          onClick={toggleRunning}
          size="icon"
          variant="ghost"
        >
          {isRunning ? <Pause size={16} /> : <Play size={16} />}
        </Button>
        <Button aria-label="Reset timer" onClick={resetTimer} size="icon" variant="ghost">
          <RotateCcw size={16} />
        </Button>
        {lastCompletedAt ? (
          <Button aria-label="Dismiss timer notice" onClick={markCycleHandled} size="icon">
            <Check size={16} />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
