"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { motion } from "framer-motion";
import { ArrowLeft, Save } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DEMO_USER_ID,
  emptyZenithData,
  loadZenithData,
  makeId,
  saveZenithData,
  type ZenithData
} from "@/lib/demo-data";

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
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    setData(loadZenithData());
  }, []);

  const currentGoal = useMemo(
    () => data.goals.find((goal) => goal.id === data.currentGoalId) ?? data.goals[0] ?? null,
    [data.currentGoalId, data.goals]
  );

  const relatedThoughts = useMemo(
    () =>
      data.brainDumps
        .filter((dump) => dump.goal_id === currentGoal?.id)
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [currentGoal?.id, data.brainDumps]
  );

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

  function handleSave() {
    if (!editor) {
      return;
    }

    const html = editor.getHTML();
    const text = stripHtml(html);

    if (!text) {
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

    setData(nextData);
    saveZenithData(nextData);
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
            <h1 className="mt-2 text-3xl font-semibold tracking-normal">Untangle the thought</h1>
            <p className="mt-2 text-sm text-sage-700">
              {currentGoal ? `Linked to ${currentGoal.title}` : "No active goal selected yet"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link className={buttonVariants({ variant: "outline" })} href="/dashboard">
              <ArrowLeft size={16} />
              Back to Path
            </Link>
            <Button onClick={handleSave}>
              <Save size={16} />
              Save
            </Button>
          </div>
        </div>
        <EditorContent editor={editor} />
        {savedAt ? <p className="text-sm text-sage-700">Saved at {savedAt}</p> : null}
      </section>

      <aside className="space-y-3">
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
