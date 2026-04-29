"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock3,
  GripVertical,
  Loader2,
  NotebookPen,
  Play,
  Trash2
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DEMO_USER_ID,
  emptyZenithData,
  getGoalHistory,
  loadZenithData,
  makeId,
  saveZenithData,
  type ZenithData
} from "@/lib/demo-data";
import type { DeconstructedMilestone, Milestone } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePomodoroStore } from "@/store/use-pomodoro-store";

function SortableMilestone({
  milestone,
  onChange,
  onDelete,
  onStart,
  onToggle
}: {
  milestone: Milestone;
  onChange: (id: string, patch: Partial<Milestone>) => void;
  onDelete: (id: string) => void;
  onStart: (milestone: Milestone) => void;
  onToggle: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: milestone.id
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative", isDragging && "z-20 opacity-80")}
    >
      <Card className="grid gap-4 p-4 sm:grid-cols-[auto_1fr_auto]">
        <button
          className="mt-1 flex h-9 w-9 cursor-grab items-center justify-center rounded-xl text-sage-500 hover:bg-sage-50"
          aria-label="Drag milestone"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>
        <div className="min-w-0 space-y-3">
          <Input
            aria-label="Milestone title"
            value={milestone.title}
            onChange={(event) => onChange(milestone.id, { title: event.target.value })}
          />
          <Textarea
            aria-label="Milestone description"
            value={milestone.description}
            onChange={(event) => onChange(milestone.id, { description: event.target.value })}
          />
          <label className="flex max-w-xs items-center gap-3 text-sm text-sage-700">
            <span>Pomodoros</span>
            <input
              className="h-2 w-full accent-sage-500"
              min={1}
              max={8}
              type="range"
              value={milestone.estimated_pomodoros}
              onChange={(event) =>
                onChange(milestone.id, { estimated_pomodoros: Number(event.target.value) })
              }
            />
            <span className="w-5 text-right font-medium">{milestone.estimated_pomodoros}</span>
          </label>
        </div>
        <div className="flex items-center gap-2 sm:flex-col">
          <Button
            aria-label="Start milestone"
            onClick={() => onStart(milestone)}
            size="icon"
            variant="secondary"
          >
            <Play size={16} />
          </Button>
          <Button
            aria-label="Toggle milestone complete"
            onClick={() => onToggle(milestone.id)}
            size="icon"
            variant={milestone.status === "completed" ? "default" : "outline"}
          >
            <CheckCircle2 size={16} />
          </Button>
          <Button aria-label="Delete milestone" onClick={() => onDelete(milestone.id)} size="icon" variant="danger">
            <Trash2 size={16} />
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<ZenithData>(emptyZenithData);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [goalText, setGoalText] = useState("");
  const [granularity, setGranularity] = useState(5);
  const [historyTab, setHistoryTab] = useState<"active" | "completed">("active");
  const [showCompletionGlow, setShowCompletionGlow] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const startMilestone = usePomodoroStore((state) => state.startMilestone);
  const lastCompletedAt = usePomodoroStore((state) => state.lastCompletedAt);
  const activeMilestoneId = usePomodoroStore((state) => state.activeMilestoneId);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    setData(loadZenithData());
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (hasLoaded) {
      saveZenithData(data);
    }
  }, [data, hasLoaded]);

  useEffect(() => {
    if (lastCompletedAt && activeMilestoneId) {
      setNotice("Session ended. Task preserved for the next round until you mark it complete.");
    }
  }, [activeMilestoneId, lastCompletedAt]);

  const currentGoal = useMemo(
    () => data.goals.find((goal) => goal.id === data.currentGoalId) ?? data.goals[0] ?? null,
    [data.currentGoalId, data.goals]
  );

  const milestones = useMemo(
    () =>
      data.milestones
        .filter((milestone) => milestone.goal_id === currentGoal?.id)
        .sort((a, b) => a.order - b.order),
    [currentGoal?.id, data.milestones]
  );

  const goalHistory = useMemo(() => getGoalHistory(data), [data]);
  const activeGoals = useMemo(() => goalHistory.filter((goal) => !goal.isCompleted), [goalHistory]);
  const completedGoals = useMemo(() => goalHistory.filter((goal) => goal.isCompleted), [goalHistory]);
  const visibleHistory = historyTab === "completed" ? completedGoals : activeGoals;

  function updateData(updater: (current: ZenithData) => ZenithData) {
    setData((current) => updater(current));
  }

  function selectGoal(goalId: string) {
    const nextData = { ...data, currentGoalId: goalId };
    setData(nextData);
    saveZenithData(nextData);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = goalText.trim();

    if (!title) {
      return;
    }

    setIsLoading(true);
    setNotice("");

    const response = await fetch("/api/deconstruct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal: title, granularity })
    });

    const generated = (await response.json()) as DeconstructedMilestone[];
    const goalId = makeId();
    const createdAt = new Date().toISOString();

    updateData((current) => ({
      ...current,
      currentGoalId: goalId,
      goals: [
        {
          id: goalId,
          user_id: DEMO_USER_ID,
          title,
          created_at: createdAt
        },
        ...current.goals
      ],
      milestones: [
        ...current.milestones,
        ...generated.map((item, index) => ({
          id: makeId(),
          goal_id: goalId,
          title: item.title,
          description: item.description,
          estimated_pomodoros: item.estimated_poms,
          status: "pending" as const,
          order: index
        }))
      ]
    }));

    setGoalText("");
    setIsLoading(false);
  }

  function handleMilestoneChange(id: string, patch: Partial<Milestone>) {
    updateData((current) => ({
      ...current,
      milestones: current.milestones.map((milestone) =>
        milestone.id === id ? { ...milestone, ...patch } : milestone
      )
    }));
  }

  function handleDelete(id: string) {
    updateData((current) => ({
      ...current,
      milestones: current.milestones.filter((milestone) => milestone.id !== id)
    }));
  }

  function handleToggle(id: string) {
    updateData((current) => {
      const toggledMilestone = current.milestones.find((milestone) => milestone.id === id);
      const wasCurrentPathComplete =
        currentGoal &&
        current.milestones.some((milestone) => milestone.goal_id === currentGoal.id) &&
        current.milestones
          .filter((milestone) => milestone.goal_id === currentGoal.id)
          .every((milestone) => milestone.status === "completed");
      const nextMilestones = current.milestones.map((milestone) =>
        milestone.id === id
          ? {
              ...milestone,
              status: milestone.status === "completed" ? ("pending" as const) : ("completed" as const)
            }
          : milestone
      );
      const isCurrentPathComplete =
        currentGoal &&
        toggledMilestone?.goal_id === currentGoal.id &&
        nextMilestones
          .filter((milestone) => milestone.goal_id === currentGoal.id)
          .every((milestone) => milestone.status === "completed");

      if (!wasCurrentPathComplete && isCurrentPathComplete) {
        setShowCompletionGlow(true);
        window.setTimeout(() => setShowCompletionGlow(false), 1200);
      }

      return {
        ...current,
        milestones: nextMilestones
      };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    updateData((current) => {
      const goalMilestones = current.milestones
        .filter((milestone) => milestone.goal_id === currentGoal?.id)
        .sort((a, b) => a.order - b.order);
      const oldIndex = goalMilestones.findIndex((milestone) => milestone.id === active.id);
      const newIndex = goalMilestones.findIndex((milestone) => milestone.id === over.id);
      const reordered = arrayMove(goalMilestones, oldIndex, newIndex).map((milestone, index) => ({
        ...milestone,
        order: index
      }));
      const other = current.milestones.filter((milestone) => milestone.goal_id !== currentGoal?.id);

      return { ...current, milestones: [...other, ...reordered] };
    });
  }

  function handleBrainDump() {
    if (currentGoal) {
      selectGoal(currentGoal.id);
    }
  }

  return (
    <>
      {showCompletionGlow ? (
        <motion.div
          animate={{ opacity: [0, 1, 0], scale: [0.1, 1.75, 2.4] }}
          className="pointer-events-none fixed inset-0 z-50 bg-[radial-gradient(circle_at_center,rgba(187,247,208,0.92)_0%,rgba(220,252,231,0.62)_28%,rgba(240,253,244,0.22)_52%,rgba(248,250,249,0)_74%)]"
          initial={{ opacity: 0, scale: 0.1 }}
          transition={{ duration: 1.15, ease: "easeOut" }}
        />
      ) : null}
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr]"
        initial={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.28 }}
      >
      <section className="space-y-5">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.14em] text-sage-600">Calm path</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal text-foreground">
            What&apos;s on your mind today? Let&apos;s break it down.
          </h1>
        </div>
        <Card className="p-5">
          <form className="space-y-5" onSubmit={handleSubmit}>
            <Input
              placeholder="Macroeconomics Finals"
              value={goalText}
              onChange={(event) => setGoalText(event.target.value)}
            />
            <label className="block space-y-2 text-sm font-medium text-sage-800">
              <span>Granularity · {granularity}</span>
              <input
                className="h-2 w-full accent-sage-500"
                min={1}
                max={5}
                type="range"
                value={granularity}
                onChange={(event) => setGranularity(Number(event.target.value))}
              />
            </label>
            <Button className="w-full" disabled={isLoading} type="submit">
              {isLoading ? <Loader2 className="animate-spin" size={16} /> : null}
              Deconstruct goal
            </Button>
          </form>
        </Card>
        {currentGoal ? (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={`/scratchpad?goalId=${currentGoal.id}`}
            onClick={handleBrainDump}
          >
            <NotebookPen size={16} />
            Brain Dump for this goal
          </Link>
        ) : null}
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Clock3 className="text-sage-600" size={17} />
            <div>
              <p className="text-sm font-medium text-sage-700">Path History</p>
              <h2 className="text-lg font-semibold">Saved milestone sets</h2>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 rounded-xl bg-sage-50 p-1">
            {[
              { id: "active" as const, label: "In Progress", count: activeGoals.length },
              { id: "completed" as const, label: "Completed", count: completedGoals.length }
            ].map((tab) => (
              <button
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition",
                  historyTab === tab.id ? "bg-linen text-sage-900 shadow-sm" : "text-sage-700 hover:text-sage-900"
                )}
                key={tab.id}
                onClick={() => setHistoryTab(tab.id)}
                type="button"
              >
                {tab.label} <span className="text-xs text-sage-600">{tab.count}</span>
              </button>
            ))}
          </div>
          {goalHistory.length === 0 ? (
            <p className="mt-4 text-sm leading-6 text-sage-700">
              Deconstructed goals will stay here so you can return to old paths.
            </p>
          ) : visibleHistory.length === 0 ? (
            <p className="mt-4 text-sm leading-6 text-sage-700">
              {historyTab === "completed"
                ? "Completed paths will move here once every milestone is checked off."
                : "Active paths will appear here while they still have open milestones."}
            </p>
          ) : (
            <div className="mt-4 max-h-[360px] space-y-2 overflow-y-auto pr-1">
              {visibleHistory.map((goal) => {
                const isSelected = goal.id === currentGoal?.id;

                return (
                  <button
                    className={cn(
                      "w-full rounded-xl border p-3 text-left transition hover:border-sage-300 hover:bg-sage-50",
                      isSelected ? "border-sage-300 bg-sage-50" : "border-sage-100 bg-white/60"
                    )}
                    key={goal.id}
                    onClick={() => selectGoal(goal.id)}
                    type="button"
                  >
                    <span className="block truncate text-sm font-semibold text-foreground">{goal.title}</span>
                    <span className="mt-1 block text-xs text-sage-700">
                      {goal.completedCount}/{goal.milestoneCount} milestones complete
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-sage-700">Current path</p>
            <h2 className="text-2xl font-semibold">{currentGoal?.title ?? "No goal yet"}</h2>
          </div>
          {notice ? <p className="max-w-md text-sm text-sage-700">{notice}</p> : null}
        </div>

        {milestones.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sage-200 bg-linen px-6 py-16 text-center shadow-soft">
            <p className="text-lg font-medium">What&apos;s on your mind today? Let&apos;s break it down.</p>
            <p className="mt-2 text-sm text-sage-700">A generated path will appear here as editable milestones.</p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={milestones.map((milestone) => milestone.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {milestones.map((milestone, index) => (
                  <div className="grid grid-cols-[28px_1fr] gap-3" key={milestone.id}>
                    <div className="flex flex-col items-center pt-5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sage-500 text-xs font-semibold text-white">
                        {index + 1}
                      </span>
                      {index < milestones.length - 1 ? <span className="mt-2 h-full w-px bg-sage-200" /> : null}
                    </div>
                    <SortableMilestone
                      milestone={milestone}
                      onChange={handleMilestoneChange}
                      onDelete={handleDelete}
                      onStart={(item) => startMilestone(item.id, item.title)}
                      onToggle={handleToggle}
                    />
                  </div>
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </section>
      </motion.div>
    </>
  );
}
