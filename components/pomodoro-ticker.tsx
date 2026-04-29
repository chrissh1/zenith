"use client";

import { useEffect } from "react";
import { usePomodoroStore } from "@/store/use-pomodoro-store";

export function PomodoroTicker() {
  const isRunning = usePomodoroStore((state) => state.isRunning);
  const secondsRemaining = usePomodoroStore((state) => state.secondsRemaining);
  const completeTick = usePomodoroStore((state) => state.completeTick);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const interval = window.setInterval(() => {
      const current = usePomodoroStore.getState().secondsRemaining;

      if (current <= 1) {
        completeTick();
        return;
      }

      usePomodoroStore.setState({ secondsRemaining: current - 1 });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [completeTick, isRunning, secondsRemaining]);

  return null;
}
