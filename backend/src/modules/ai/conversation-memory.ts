import { z } from "zod";
import { AI_VIEW_NAMES, type AiViewName } from "./schema-context.js";

const aiViewSchema = z.custom<AiViewName>(
  (value) =>
    typeof value === "string" && AI_VIEW_NAMES.includes(value as never),
);

export const conversationMemorySchema = z
  .object({
    version: z.literal(1),
    intent: z.literal("data_question"),
    question: z.string().trim().min(1).max(500),
    answerSummary: z.string().trim().min(1).max(500),
    relevantViews: z.array(aiViewSchema).max(AI_VIEW_NAMES.length),
    queries: z
      .array(
        z
          .object({
            sql: z.string().trim().min(1).max(4_000),
            purpose: z.string().trim().min(1).max(500).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(3),
  })
  .strict();

export type ConversationMemory = z.infer<typeof conversationMemorySchema>;

const conversationMetadataSchema = z
  .object({ memory: conversationMemorySchema.optional() })
  .passthrough();

export function memoryFromMetadata(value: unknown): ConversationMemory | null {
  const parsed = conversationMetadataSchema.safeParse(value);
  return parsed.success ? (parsed.data.memory ?? null) : null;
}
