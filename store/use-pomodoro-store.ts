"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type TimerMode = "focus" | "break";

type PomodoroState = {
  activeMilestoneId: string | null;
  activeMilestoneTitle: string | null;
  mode: TimerMode;
  secondsRemaining: number;
  isRunning: boolean;
  sessionCount: Record<string, number>;
  lastCompletedAt: number | null;
  startMilestone: (id: string, title: string) => void;
  toggleRunning: () => void;
  resetTimer: () => void;
  completeTick: () => void;
  markCycleHandled: () => void;
  setMode: (mode: TimerMode) => void;
};

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

export const usePomodoroStore = create<PomodoroState>()(
  persist(
    (set, get) => ({
      activeMilestoneId: null,
      activeMilestoneTitle: null,
      mode: "focus",
      secondsRemaining: FOCUS_SECONDS,
      isRunning: false,
      sessionCount: {},
      lastCompletedAt: null,
      startMilestone: (id, title) =>
        set({
          activeMilestoneId: id,
          activeMilestoneTitle: title,
          mode: "focus",
          secondsRemaining: FOCUS_SECONDS,
          isRunning: true,
          lastCompletedAt: null
        }),
      toggleRunning: () => set((state) => ({ isRunning: !state.isRunning })),
      resetTimer: () =>
        set((state) => ({
          secondsRemaining: state.mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS,
          isRunning: false,
          lastCompletedAt: null
        })),
      completeTick: () => {
        const state = get();
        const activeId = state.activeMilestoneId;

        set({
          isRunning: false,
          lastCompletedAt: Date.now(),
          secondsRemaining: state.mode === "focus" ? BREAK_SECONDS : FOCUS_SECONDS,
          mode: state.mode === "focus" ? "break" : "focus",
          sessionCount: activeId
            ? {
                ...state.sessionCount,
                [activeId]: (state.sessionCount[activeId] ?? 0) + 1
              }
            : state.sessionCount
        });
      },
      markCycleHandled: () => set({ lastCompletedAt: null }),
      setMode: (mode) =>
        set({
          mode,
          secondsRemaining: mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS,
          isRunning: false,
          lastCompletedAt: null
        })
    }),
    {
      name: "zenith-pomodoro"
    }
  )
);
