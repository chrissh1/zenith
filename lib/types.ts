export type MilestoneStatus = "pending" | "completed";

export type Goal = {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
};

export type Milestone = {
  id: string;
  goal_id: string;
  title: string;
  description: string;
  estimated_pomodoros: number;
  status: MilestoneStatus;
  order: number;
};

export type BrainDump = {
  id: string;
  user_id: string;
  goal_id: string | null;
  content: string;
  created_at: string;
};

export type DeconstructedMilestone = {
  title: string;
  description: string;
  estimated_poms: number;
};
