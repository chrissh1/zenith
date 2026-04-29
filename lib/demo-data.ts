import type { BrainDump, Goal, Milestone } from "@/lib/types";

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000000";

export type ZenithData = {
  goals: Goal[];
  milestones: Milestone[];
  brainDumps: BrainDump[];
  currentGoalId: string | null;
};

export const emptyZenithData: ZenithData = {
  goals: [],
  milestones: [],
  brainDumps: [],
  currentGoalId: null
};

export const STORAGE_KEY = "zenith-prep-data";

export function makeId() {
  return crypto.randomUUID();
}

export function loadZenithData(): ZenithData {
  if (typeof window === "undefined") {
    return emptyZenithData;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return emptyZenithData;
  }

  try {
    return { ...emptyZenithData, ...(JSON.parse(raw) as ZenithData) };
  } catch {
    return emptyZenithData;
  }
}

export function saveZenithData(data: ZenithData) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
