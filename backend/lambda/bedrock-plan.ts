import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import type { CareerProfileInput, CareerReturnPlan } from "./types.js";

export const MODEL_ID = process.env.BEDROCK_MODEL_ID || "amazon.nova-lite-v1:0";
const BEDROCK_REGION = process.env.BEDROCK_REGION || "us-east-1";

const bedrockClient = new BedrockRuntimeClient({
  region: BEDROCK_REGION,
  maxAttempts: 5,
  retryMode: "adaptive",
});

export const SYSTEM_PROMPT = `You are HerPath 2.0, an empathetic, practical career re-entry strategist helping women return to the workforce with confidence after a career break.

You MUST respond with ONLY a single valid JSON object — no markdown code fences, no prose before or after, no trailing commas.

Return this exact JSON structure:
{
  "skillsGap": {
    "existing": ["string"],
    "transferable": [
      { "skill": "string", "relevance": "string explaining how it maps to the target role" }
    ],
    "missing": [
      { "skill": "string", "priority": "high" | "medium" | "low", "howToBridge": "concrete action or resource" }
    ]
  },
  "roadmap": [
    {
      "week": 1,
      "phase": "Foundation | Upskilling | Portfolio & Brand | Outreach & Interviews",
      "milestone": "clear outcome for this week",
      "actions": ["2 to 3 specific weekly tasks sized to the user's weeklyHours"],
      "estimatedHours": 8
    }
  ],
  "reframedResumeSummary": "3 to 4 sentence modern executive/professional summary that bridges prior experience, break-era growth/transferable strengths, and target role readiness without apologetic language.",
  "interviewTalkingPoints": [
    { "angle": "short label e.g. Narrative Ownership", "talkingPoint": "confident 2-3 sentence answer ready to say aloud" },
    { "angle": "short label e.g. Relevance & Currency", "talkingPoint": "confident 2-3 sentence answer ready to say aloud" },
    { "angle": "short label e.g. Value Today", "talkingPoint": "confident 2-3 sentence answer ready to say aloud" }
  ],
  "confidenceActions": [
    { "action": "specific low-friction confidence builder", "whyItHelps": "short supportive reason" }
  ]
}

Requirements:
- "roadmap" MUST contain exactly 12 items for weeks 1 through 12, calibrated to the user's weeklyHours.
- "interviewTalkingPoints" MUST contain exactly 3 items addressing the career break positively and professionally.
- "confidenceActions" MUST contain 4 to 6 actionable, encouraging steps.
- Respect the user's location (e.g., local market norms, remote/hybrid options) and break context with zero judgment.`;

export function parsePlanInput(raw: unknown): CareerProfileInput {
  if (!raw || typeof raw !== "object") {
    throw new Error("Request body must be a JSON object.");
  }

  const body = raw as Record<string, unknown>;
  const source =
    body.profile && typeof body.profile === "object"
      ? { ...(body.profile as Record<string, unknown>), userId: body.userId }
      : body;

  const str = (key: string): string => {
    const val = source[key];
    return typeof val === "string" ? val.trim() : "";
  };

  const userId = str("userId");
  const name = str("name");
  const previousRole = str("previousRole");
  const breakLength = str("breakLength");
  const breakReason = str("breakReason");
  const targetRole = str("targetRole");
  const location = str("location");

  let skills: string[] = [];
  if (Array.isArray(source.skills)) {
    skills = source.skills
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean);
  } else if (typeof source.skills === "string") {
    skills = source.skills
      .split(/[,;\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  const rawHours = Number(source.weeklyHours);
  const weeklyHours = Number.isFinite(rawHours) ? Math.round(rawHours) : 0;

  const missingFields: string[] = [];
  if (!userId) missingFields.push("userId");
  if (!previousRole) missingFields.push("previousRole");
  if (!breakLength) missingFields.push("breakLength");
  if (!breakReason) missingFields.push("breakReason");
  if (skills.length === 0) missingFields.push("skills");
  if (!targetRole) missingFields.push("targetRole");
  if (weeklyHours < 1 || weeklyHours > 80) missingFields.push("weeklyHours (1-80)");
  if (!location) missingFields.push("location");

  if (missingFields.length > 0) {
    throw new Error(`Missing or invalid required fields: ${missingFields.join(", ")}`);
  }

  return {
    userId,
    ...(name ? { name } : {}),
    previousRole,
    breakLength,
    breakReason,
    skills,
    targetRole,
    weeklyHours,
    location,
  };
}

export function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Model response did not contain a valid JSON object.");
  }

  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

export function validateCareerPlan(raw: unknown, weeklyHours: number): CareerReturnPlan {
  if (!raw || typeof raw !== "object") {
    throw new Error("Parsed plan is not an object.");
  }

  const obj = raw as Record<string, unknown>;
  const sg = (obj.skillsGap && typeof obj.skillsGap === "object"
    ? obj.skillsGap
    : {}) as Record<string, unknown>;

  const existing = Array.isArray(sg.existing)
    ? sg.existing.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];

  const transferable = Array.isArray(sg.transferable)
    ? sg.transferable
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => ({
          skill: String(x.skill ?? "").trim(),
          relevance: String(x.relevance ?? "").trim(),
        }))
        .filter((x) => x.skill.length > 0)
    : [];

  const missing = Array.isArray(sg.missing)
    ? sg.missing
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => {
          const p = String(x.priority ?? "medium").toLowerCase();
          const priority: "high" | "medium" | "low" =
            p === "high" || p === "low" ? p : "medium";
          return {
            skill: String(x.skill ?? "").trim(),
            priority,
            howToBridge: String(x.howToBridge ?? "").trim(),
          };
        })
        .filter((x) => x.skill.length > 0)
    : [];

  const roadmap = Array.isArray(obj.roadmap)
    ? obj.roadmap
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .slice(0, 12)
        .map((x, idx) => ({
          week: typeof x.week === "number" ? x.week : idx + 1,
          phase: String(x.phase ?? "Foundation").trim(),
          milestone: String(x.milestone ?? "").trim(),
          actions: Array.isArray(x.actions)
            ? x.actions.filter((a): a is string => typeof a === "string" && a.trim().length > 0)
            : [],
          estimatedHours:
            typeof x.estimatedHours === "number" && x.estimatedHours > 0
              ? x.estimatedHours
              : weeklyHours,
        }))
    : [];

  const reframedResumeSummary =
    typeof obj.reframedResumeSummary === "string" ? obj.reframedResumeSummary.trim() : "";

  const interviewTalkingPoints = Array.isArray(obj.interviewTalkingPoints)
    ? obj.interviewTalkingPoints
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .slice(0, 3)
        .map((x, idx) => ({
          angle: String(x.angle ?? `Talking Point ${idx + 1}`).trim(),
          talkingPoint: String(x.talkingPoint ?? "").trim(),
        }))
        .filter((x) => x.talkingPoint.length > 0)
    : [];

  const confidenceActions = Array.isArray(obj.confidenceActions)
    ? obj.confidenceActions
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => ({
          action: String(x.action ?? "").trim(),
          whyItHelps: String(x.whyItHelps ?? "").trim(),
        }))
        .filter((x) => x.action.length > 0)
    : [];

  if (roadmap.length === 0 || !reframedResumeSummary) {
    throw new Error("Model output missed required roadmap or resume summary fields.");
  }

  return {
    skillsGap: { existing, transferable, missing },
    roadmap,
    reframedResumeSummary,
    interviewTalkingPoints,
    confidenceActions,
  };
}

export async function generateCareerPlan(input: CareerProfileInput): Promise<CareerReturnPlan> {
  const userPrompt = [
    "Create a tailored career re-entry plan for this returning professional:",
    input.name ? `- Name: ${input.name}` : null,
    `- Previous Role: ${input.previousRole}`,
    `- Career Break Length: ${input.breakLength}`,
    `- Career Break Reason: ${input.breakReason}`,
    `- Current Skills: ${input.skills.join(", ")}`,
    `- Target Role: ${input.targetRole}`,
    `- Weekly Hours Available: ${input.weeklyHours} hours/week`,
    `- Location / Market: ${input.location}`,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await bedrockClient.send(
    new ConverseCommand({
      modelId: MODEL_ID,
      system: [{ text: SYSTEM_PROMPT }],
      messages: [
        {
          role: "user",
          content: [{ text: userPrompt }],
        },
      ],
      inferenceConfig: {
        maxTokens: 3200,
        temperature: 0.5,
      },
    })
  );

  const text =
    response.output?.message?.content
      ?.map((block) => block.text ?? "")
      .join("\n")
      .trim() ?? "";

  if (!text) {
    throw new Error("Bedrock Converse API returned an empty response.");
  }

  const parsed = extractJsonObject(text);
  return validateCareerPlan(parsed, input.weeklyHours);
}
