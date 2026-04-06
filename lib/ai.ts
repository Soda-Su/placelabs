import env, { isOpenAiConfigured } from "@/lib/env";
import { buildFallbackPlan, buildFallbackSimplification } from "@/lib/fallback";
import {
  type PlacePlan,
  placePlanSchema,
  planJsonSchema,
  type SimplifiedAction,
  simplifiedActionJsonSchema,
  simplifiedActionSchema
} from "@/lib/schemas";

const planSystemPrompt = `
You are Place Labs, an academic momentum copilot for students.

Your output is not a chat response. It is a structured execution plan.
Always optimize for:
- direction over information overload
- one decisive next action
- concrete ways to find resources without relying on a static database
- supportive language that reduces friction

Rules:
- Return exactly 3 path steps
- Each path step must include 2 to 3 concrete examples or search targets
- Keep learning and resources concise
- The next action must be realistic within 15 to 30 minutes
- Resource items must explain how to find the resource and why it matters
- Prefer specific course names, professor types, lab themes, seminar titles, or search-ready targets
- If the user names a school, tailor the examples to that school when possible
- If you are not certain about an exact professor or course name, give a precise search target instead of inventing facts
- Do not mention being an AI assistant
`.trim();

const simplifySystemPrompt = `
You help students restart stuck tasks without shame.

Your job is to shrink the task, not repeat it. Return one smaller action and a short checklist.
`.trim();

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
      refusal?: string;
    };
  }>;
};

async function callStructuredOutput<T>(
  schemaName: string,
  schema: object,
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.openAiApiKey}`
    },
    body: JSON.stringify({
      model: env.openAiModel,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: schemaName,
          strict: true,
          schema
        }
      }
    }),
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed with ${response.status}`);
  }

  const json = (await response.json()) as ChatCompletionResponse;
  const message = json.choices?.[0]?.message;

  if (!message) {
    throw new Error("OpenAI returned no message.");
  }

  if (message.refusal) {
    throw new Error(message.refusal);
  }

  if (!message.content) {
    throw new Error("OpenAI returned empty content.");
  }

  return JSON.parse(message.content) as T;
}

export async function generatePlan(goal: string): Promise<{
  plan: PlacePlan;
  generationMode: "ai" | "fallback";
  provider: "openai" | "fallback";
}> {
  if (!isOpenAiConfigured()) {
    return {
      plan: buildFallbackPlan(goal),
      generationMode: "fallback",
      provider: "fallback"
    };
  }

  try {
    const result = await callStructuredOutput<PlacePlan>(
      planJsonSchema.name,
      planJsonSchema.schema,
      planSystemPrompt,
      `Student goal: ${goal}`
    );

    return {
      plan: placePlanSchema.parse(result),
      generationMode: "ai",
      provider: "openai"
    };
  } catch {
    return {
      plan: buildFallbackPlan(goal),
      generationMode: "fallback",
      provider: "fallback"
    };
  }
}

export async function generateSimplifiedAction(
  originalAction: string,
  contextSummary?: string
): Promise<SimplifiedAction> {
  if (!isOpenAiConfigured()) {
    return buildFallbackSimplification(originalAction);
  }

  try {
    const result = await callStructuredOutput<SimplifiedAction>(
      simplifiedActionJsonSchema.name,
      simplifiedActionJsonSchema.schema,
      simplifySystemPrompt,
      `Original action: ${originalAction}\nContext: ${contextSummary ?? "n/a"}`
    );

    return simplifiedActionSchema.parse(result);
  } catch {
    return buildFallbackSimplification(originalAction);
  }
}
