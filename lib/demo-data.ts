import type { BrainDump, Goal, Milestone } from "@/lib/types";

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000000";

export type ZenithData = {
  goals: Goal[];
  milestones: Milestone[];
  brainDumps: BrainDump[];
  currentGoalId: string | null;
};

export type GoalHistoryItem = Goal & {
  completedCount: number;
  isCompleted: boolean;
  milestoneCount: number;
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

export function getGoalHistory(data: ZenithData): GoalHistoryItem[] {
  return data.goals
    .map((goal) => {
      const goalMilestones = data.milestones.filter((milestone) => milestone.goal_id === goal.id);
      const completedCount = goalMilestones.filter((milestone) => milestone.status === "completed").length;

      return {
        ...goal,
        completedCount,
        isCompleted: goalMilestones.length > 0 && completedCount === goalMilestones.length,
        milestoneCount: goalMilestones.length
      };
    })
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
