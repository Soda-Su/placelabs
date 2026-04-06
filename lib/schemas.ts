import { z } from "zod";

export const planStepSchema = z.object({
  step: z.number().int().min(1).max(3),
  what: z.string().min(1),
  why: z.string().min(1),
  examples: z.array(z.string().min(1)).min(2).max(3)
});

export const learningItemSchema = z.object({
  topic: z.string().min(1),
  explanation: z.string().min(1)
});

export const resourceItemSchema = z.object({
  type: z.string().min(1),
  how_to_find: z.string().min(1),
  why_it_matters: z.string().min(1)
});

export const nextActionSchema = z.object({
  action: z.string().min(1),
  rationale: z.string().min(1),
  output_type: z.enum(["email", "message", "checklist"]),
  output: z.string().min(1),
  estimated_minutes: z.number().int().min(15).max(30)
});

export const placePlanSchema = z.object({
  summary: z.string().min(1),
  path_plan: z.array(planStepSchema).length(3),
  learning: z.array(learningItemSchema).min(2).max(4),
  resources: z.array(resourceItemSchema).min(2).max(4),
  next_action: nextActionSchema
});

export const commitmentRequestSchema = z.object({
  planId: z.string().uuid(),
  action: z.object({
    action: z.string().min(1),
    output: z.string().min(1),
    output_type: z.enum(["email", "message", "checklist"]),
    estimated_minutes: z.number().int().min(15).max(30)
  }),
  deadline: z.string().datetime()
});

export const checkInRequestSchema = z.object({
  commitmentId: z.string().uuid(),
  response: z.enum(["done", "not_yet"])
});

export const calendarEventRequestSchema = z.object({
  commitmentId: z.string().uuid(),
  slotStart: z.string().datetime(),
  slotEnd: z.string().datetime()
});

export const simplifiedActionSchema = z.object({
  encouragement: z.string().min(1),
  simplified_action: z.string().min(1),
  checklist: z.array(z.string().min(1)).min(2).max(4)
});

export const planJsonSchema = {
  name: "place_labs_plan",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["summary", "path_plan", "learning", "resources", "next_action"],
    properties: {
      summary: {
        type: "string"
      },
      path_plan: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["step", "what", "why", "examples"],
          properties: {
            step: { type: "integer", minimum: 1, maximum: 3 },
            what: { type: "string" },
            why: { type: "string" },
            examples: {
              type: "array",
              minItems: 2,
              maxItems: 3,
              items: { type: "string" }
            }
          }
        }
      },
      learning: {
        type: "array",
        minItems: 2,
        maxItems: 4,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["topic", "explanation"],
          properties: {
            topic: { type: "string" },
            explanation: { type: "string" }
          }
        }
      },
      resources: {
        type: "array",
        minItems: 2,
        maxItems: 4,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["type", "how_to_find", "why_it_matters"],
          properties: {
            type: { type: "string" },
            how_to_find: { type: "string" },
            why_it_matters: { type: "string" }
          }
        }
      },
      next_action: {
        type: "object",
        additionalProperties: false,
        required: [
          "action",
          "rationale",
          "output_type",
          "output",
          "estimated_minutes"
        ],
        properties: {
          action: { type: "string" },
          rationale: { type: "string" },
          output_type: {
            type: "string",
            enum: ["email", "message", "checklist"]
          },
          output: { type: "string" },
          estimated_minutes: {
            type: "integer",
            minimum: 15,
            maximum: 30
          }
        }
      }
    }
  }
} as const;

export const simplifiedActionJsonSchema = {
  name: "simplified_action",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["encouragement", "simplified_action", "checklist"],
    properties: {
      encouragement: { type: "string" },
      simplified_action: { type: "string" },
      checklist: {
        type: "array",
        minItems: 2,
        maxItems: 4,
        items: { type: "string" }
      }
    }
  }
} as const;

export type PlacePlan = z.infer<typeof placePlanSchema>;
export type CommitmentRequest = z.infer<typeof commitmentRequestSchema>;
export type CheckInRequest = z.infer<typeof checkInRequestSchema>;
export type CalendarEventRequest = z.infer<typeof calendarEventRequestSchema>;
export type SimplifiedAction = z.infer<typeof simplifiedActionSchema>;
