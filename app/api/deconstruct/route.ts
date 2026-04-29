import { NextResponse } from "next/server";
import type { DeconstructedMilestone } from "@/lib/types";

const fallbackPlans = {
  exam: [
    {
      title: "Identify exam topics",
      description: (goal: string) =>
        `List the exact units, formulas, concepts, and question formats most likely to appear on ${goal}.`
    },
    {
      title: "Drill weak concepts",
      description: (goal: string) =>
        `Turn the hardest parts of ${goal} into flashcards, worked examples, and short recall checks.`
    },
    {
      title: "Practice exam problems",
      description: (goal: string) =>
        `Complete representative ${goal} problems under time pressure, then mark every mistake by concept.`
    },
    {
      title: "Repair mistakes",
      description: (goal: string) =>
        `Rework missed ${goal} questions without notes until the reasoning is repeatable.`
    },
    {
      title: "Simulate test day",
      description: (goal: string) =>
        `Run a timed ${goal} review set and write a final checklist of formulas, traps, and review priorities.`
    }
  ],
  project: [
    {
      title: "Define deliverables",
      description: (goal: string) =>
        `Write the acceptance criteria, required files, data, and submission checklist for ${goal}.`
    },
    {
      title: "Build the smallest version",
      description: (goal: string) =>
        `Create the minimal working structure for ${goal} so the core workflow runs end to end.`
    },
    {
      title: "Implement core pieces",
      description: (goal: string) =>
        `Complete the main components, queries, screens, or logic that make ${goal} functional.`
    },
    {
      title: "Test and revise",
      description: (goal: string) =>
        `Run ${goal} against realistic examples, fix broken assumptions, and document remaining edge cases.`
    },
    {
      title: "Package for submission",
      description: (goal: string) =>
        `Clean up naming, instructions, final outputs, and presentation details needed to turn in ${goal}.`
    }
  ],
  design: [
    {
      title: "Clarify the target behavior",
      description: (goal: string) =>
        `Define what ${goal} must predict, generate, optimize, or explain, including inputs and outputs.`
    },
    {
      title: "Choose the model approach",
      description: (goal: string) =>
        `Compare simple baselines and candidate architectures for ${goal}, then pick one justified starting point.`
    },
    {
      title: "Prepare data and features",
      description: (goal: string) =>
        `Identify the dataset, labels, preprocessing, and evaluation split needed to make ${goal} measurable.`
    },
    {
      title: "Prototype and evaluate",
      description: (goal: string) =>
        `Build a first version of ${goal}, record metrics, and inspect examples where the model fails.`
    },
    {
      title: "Refine the design",
      description: (goal: string) =>
        `Adjust features, assumptions, or architecture for ${goal} based on the evaluation results.`
    }
  ],
  general: [
    {
      title: "Define the finish line",
      description: (goal: string) =>
        `Write what done means for ${goal}, including the visible output and the criteria it must satisfy.`
    },
    {
      title: "Break down the core work",
      description: (goal: string) =>
        `Split ${goal} into the few concrete actions that create the main deliverable or learning outcome.`
    },
    {
      title: "Complete the hardest piece",
      description: (goal: string) =>
        `Spend one focused block on the part of ${goal} most likely to block progress.`
    },
    {
      title: "Review against criteria",
      description: (goal: string) =>
        `Compare ${goal} against the original finish line and list the specific gaps left to close.`
    },
    {
      title: "Finalize and hand off",
      description: (goal: string) =>
        `Polish, package, or summarize ${goal} so it is ready to submit, present, or use.`
    }
  ]
} satisfies Record<
  string,
  Array<{
    title: string;
    description: (goal: string) => string;
  }>
>;

function inferGoalType(goal: string) {
  const normalized = goal.toLowerCase();

  if (/\b(exam|test|quiz|midterm|final|study)\b/.test(normalized)) {
    return "exam";
  }

  if (/\b(project|database|app|website|program|assignment|build|finish|submit)\b/.test(normalized)) {
    return "project";
  }

  if (/\b(model|design|architecture|classifier|predict|train|ml|machine learning)\b/.test(normalized)) {
    return "design";
  }

  return "general";
}

function fallbackMilestones(goal: string, granularity: number): DeconstructedMilestone[] {
  const goalLabel = goal.length > 48 ? `${goal.slice(0, 45)}...` : goal;
  const plan = fallbackPlans[inferGoalType(goal)];

  return Array.from({ length: granularity }, (_, index) => ({
    title: `${plan[index]?.title ?? `Focused work block ${index + 1}`}: ${goalLabel}`,
    description:
      plan[index]?.description(goal) ??
      `Complete a concrete, checkable piece of ${goal} and write what remains afterward.`,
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

function buildMessages(goal: string, granularity: number) {
  const prompt = [
    `Goal: ${goal}`,
    `Create exactly ${granularity} actionable study milestones for this specific goal.`,
    "Each milestone must be different in purpose and phrasing.",
    "Descriptions must name the concrete artifact, action, or decision for that milestone. Do not reuse one sentence frame across milestones.",
    "Adapt to the type of goal: projects need deliverables, implementation, testing, and packaging; exams need topics, drills, mistakes, and timed practice; model-design work needs objective, data, baseline, evaluation, and iteration.",
    "Avoid school-only boilerplate unless the goal is actually an exam. Never say 'Collect the syllabus, past notes, and weak areas' for projects, design work, or generic goals.",
    "Do not use generic checkpoint titles like Review core concepts, Practice problems, or Final rehearsal unless they are customized with the exact topic and action.",
    "Good examples: for 'finish database project', include schema review, query implementation, seed data, test cases, and README/submission packaging. For 'design a model', include target behavior, data/features, baseline, metrics, and error analysis.",
    "Return one JSON object only, with this shape:",
    '{"milestones":[{"title":"topic-specific title","description":"topic-specific action","estimated_poms":2}]}'
  ].join("\n");

  return [
    {
      role: "system",
      content:
        "You deconstruct stressful academic goals into calm, highly specific study milestones. The milestones must be tailored to the user's exact goal, not reusable templates. Respond with valid JSON only."
    },
    {
      role: "user",
      content: prompt
    }
  ];
}

async function deconstructWithOllama(
  baseUrl: string,
  model: string,
  goal: string,
  granularity: number
) {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, "");
  const messages = buildMessages(goal, granularity);

  if (normalizedBaseUrl.endsWith("/v1")) {
    const response = await fetch(`${normalizedBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        response_format: { type: "json_object" },
        messages
      })
    });

    if (!response.ok) {
      return undefined;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    return data.choices?.[0]?.message?.content;
  }

  const response = await fetch(`${normalizedBaseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      options: {
        temperature: 0.25
      },
      messages
    })
  });

  if (!response.ok) {
    return undefined;
  }

  const data = (await response.json()) as {
    message?: { content?: string };
  };

  return data.message?.content;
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

  const ollamaBaseUrl = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
  const ollamaModel = process.env.OLLAMA_MODEL ?? "llama3.2";

  let content: string | undefined;
  try {
    content = await deconstructWithOllama(ollamaBaseUrl, ollamaModel, goal, granularity);
  } catch {
    return NextResponse.json(fallbackMilestones(goal, granularity));
  }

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
