"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { motion } from "framer-motion";
import { ArrowLeft, Clock3, Save } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DEMO_USER_ID,
  emptyZenithData,
  getGoalHistory,
  loadZenithData,
  makeId,
  saveZenithData,
  type ZenithData
} from "@/lib/demo-data";
import { cn } from "@/lib/utils";

function stripHtml(html: string) {
  if (typeof window === "undefined") {
    return html;
  }

  const element = window.document.createElement("div");
  element.innerHTML = html;
  return element.textContent?.trim() ?? "";
}

export default function ScratchpadPage() {
  const [data, setData] = useState<ZenithData>(emptyZenithData);
  const [historyTab, setHistoryTab] = useState<"active" | "completed">("active");
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    const loadedData = loadZenithData();
    const goalIdFromUrl = new URLSearchParams(window.location.search).get("goalId");
    const urlGoal = loadedData.goals.find((goal) => goal.id === goalIdFromUrl);
    const storedGoal = loadedData.goals.find((goal) => goal.id === loadedData.currentGoalId);
    const selectedGoalId = urlGoal?.id ?? storedGoal?.id ?? loadedData.goals[0]?.id ?? null;
    const nextData = { ...loadedData, currentGoalId: selectedGoalId };

    setData(nextData);

    if (selectedGoalId !== loadedData.currentGoalId) {
      saveZenithData(nextData);
    }
  }, []);

  const currentGoal = useMemo(
    () => data.goals.find((goal) => goal.id === data.currentGoalId) ?? null,
    [data.currentGoalId, data.goals]
  );

  const relatedThoughts = useMemo(
    () =>
      data.brainDumps
        .filter((dump) => dump.goal_id === currentGoal?.id)
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [currentGoal?.id, data.brainDumps]
  );

  const goalHistory = useMemo(() => getGoalHistory(data), [data]);
  const activeGoals = useMemo(() => goalHistory.filter((goal) => !goal.isCompleted), [goalHistory]);
  const completedGoals = useMemo(() => goalHistory.filter((goal) => goal.isCompleted), [goalHistory]);
  const visibleHistory = historyTab === "completed" ? completedGoals : activeGoals;

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Let the messy thought land here..."
      })
    ],
    content: "",
    editorProps: {
      attributes: {
        class:
          "tiptap rounded-2xl border border-sage-100 bg-linen px-5 py-5 shadow-soft focus:border-sage-300"
      }
    },
    immediatelyRender: false
  });

  function updateData(nextData: ZenithData) {
    setData(nextData);
    saveZenithData(nextData);
  }

  function selectGoal(goalId: string) {
    updateData({ ...data, currentGoalId: goalId });
  }

  function handleSave() {
    if (!editor) {
      return;
    }

    const html = editor.getHTML();
    const text = stripHtml(html);

    if (!text || !currentGoal) {
      return;
    }

    const nextData: ZenithData = {
      ...data,
      brainDumps: [
        {
          id: makeId(),
          user_id: DEMO_USER_ID,
          goal_id: currentGoal?.id ?? null,
          content: html,
          created_at: new Date().toISOString()
        },
        ...data.brainDumps
      ]
    };

    updateData(nextData);
    editor.commands.clearContent();
    setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  }

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
      initial={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.28 }}
    >
      <section className="mx-auto w-full max-w-3xl space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.14em] text-sage-600">
              Neural Scratchpad
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal">
              {currentGoal?.title ?? "Untangle the thought"}
            </h1>
            <p className="mt-2 text-sm text-sage-700">
              {currentGoal ? "Notes saved here are linked to this goal." : "No active goal selected yet"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              className={buttonVariants({ className: "h-9 whitespace-nowrap px-3 text-sm", variant: "outline" })}
              href="/dashboard"
            >
              <ArrowLeft size={16} />
              Path
            </Link>
            <Button disabled={!currentGoal} onClick={handleSave}>
              <Save size={16} />
              Save
            </Button>
          </div>
        </div>
        <EditorContent editor={editor} />
        {savedAt ? <p className="text-sm text-sage-700">Saved at {savedAt}</p> : null}
      </section>

      <aside className="space-y-3">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Clock3 className="text-sage-600" size={17} />
            <div>
              <p className="text-sm font-medium text-sage-700">Path History</p>
              <h2 className="text-lg font-semibold">Switch context</h2>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 rounded-xl bg-sage-50 p-1">
            {[
              { id: "active" as const, label: "Active", count: activeGoals.length },
              { id: "completed" as const, label: "Done", count: completedGoals.length }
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
              Deconstructed paths from the dashboard will gather here.
            </p>
          ) : visibleHistory.length === 0 ? (
            <p className="mt-4 text-sm leading-6 text-sage-700">
              {historyTab === "completed"
                ? "Completed paths will appear here once every milestone is checked off."
                : "Active paths will appear here while they still have open milestones."}
            </p>
          ) : (
            <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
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
        <div>
          <p className="text-sm font-medium text-sage-700">Related Thoughts</p>
          <h2 className="text-xl font-semibold">Same goal, earlier notes</h2>
        </div>
        {relatedThoughts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sage-200 bg-linen p-5 text-sm text-sage-700">
            Saved brain dumps for this goal will gather here.
          </div>
        ) : (
          relatedThoughts.map((dump) => (
            <Card className="p-4" key={dump.id}>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-sage-600">
                {new Date(dump.created_at).toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </p>
              <p className="mt-2 line-clamp-5 text-sm leading-6 text-foreground">
                {stripHtml(dump.content)}
              </p>
            </Card>
          ))
        )}
      </aside>
    </motion.div>
  );
}
