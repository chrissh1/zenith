import { NextResponse } from "next/server";
import type { DeconstructedMilestone } from "@/lib/types";

const fallbackTemplates = [
  "Map the exam scope",
  "Review core concepts",
  "Practice applied problems",
  "Close knowledge gaps",
  "Run a timed rehearsal"
];

function fallbackMilestones(goal: string, granularity: number): DeconstructedMilestone[] {
  return Array.from({ length: granularity }, (_, index) => ({
    title: fallbackTemplates[index] ?? `Study block ${index + 1}`,
    description:
      index === 0
        ? `Collect the syllabus, past notes, and weak areas for ${goal}.`
        : `Spend one focused session turning ${goal} into concrete recall and practice tasks.`,
    estimated_poms: index === granularity - 1 ? 2 : 1
  }));
}

function coerceMilestones(value: unknown): DeconstructedMilestone[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const record = item as Record<string, unknown>;
      const title = typeof record.title === "string" ? record.title.trim() : "";
      const description =
        typeof record.description === "string" ? record.description.trim() : "";
      const estimated =
        typeof record.estimated_poms === "number"
          ? record.estimated_poms
          : Number(record.estimated_poms);

      if (!title || !description || !Number.isFinite(estimated)) {
        return null;
      }

      return {
        title,
        description,
        estimated_poms: Math.max(1, Math.min(8, Math.round(estimated)))
      };
    })
    .filter(Boolean) as DeconstructedMilestone[];
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    goal?: string;
    granularity?: number;
  } | null;

  const goal = body?.goal?.trim();
  const granularity = Math.max(1, Math.min(5, Number(body?.granularity ?? 5)));

  if (!goal) {
    return NextResponse.json({ error: "A study goal is required." }, { status: 400 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(fallbackMilestones(goal, granularity));
  }

  const prompt = `Break the goal "${goal}" into ${granularity} actionable study milestones. Return only a JSON array of objects with 'title', 'description', and 'estimated_poms'.`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You deconstruct stressful academic goals into calm, specific study milestones. Respond with JSON only using the key milestones."
        },
        {
          role: "user",
          content: `${prompt}\n\nJSON shape: {"milestones":[{"title":"...","description":"...","estimated_poms":2}]}`
        }
      ]
    })
  });

  if (!response.ok) {
    return NextResponse.json(fallbackMilestones(goal, granularity));
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    return NextResponse.json(fallbackMilestones(goal, granularity));
  }

  try {
    const parsed = JSON.parse(content) as { milestones?: unknown } | unknown[];
    const milestones = coerceMilestones(Array.isArray(parsed) ? parsed : parsed.milestones);

    return NextResponse.json(
      milestones.length > 0 ? milestones.slice(0, granularity) : fallbackMilestones(goal, granularity)
    );
  } catch {
    return NextResponse.json(fallbackMilestones(goal, granularity));
  }
}
