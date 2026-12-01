import { describe, expect, it } from "@jest/globals";
import { memoryFromMetadata } from "./conversation-memory.js";

describe("memoryFromMetadata", () => {
  it("recupera uma memória estruturada válida", () => {
    const memory = {
      version: 1,
      intent: "data_question",
      question: "Quantas ordens estão abertas?",
      answerSummary: "Há cinco ordens abertas.",
      relevantViews: ["OrdemServico"],
      queries: [
        {
          sql: `SELECT COUNT(*) FROM ai."OrdemServico" WHERE "status" = 'ABERTA' LIMIT 1`,
        },
      ],
    };

    expect(memoryFromMetadata({ status: "answered", memory })).toEqual(memory);
  });

  it("ignora metadados antigos ou incompatíveis", () => {
    expect(memoryFromMetadata({ status: "answered" })).toBeNull();
    expect(
      memoryFromMetadata({
        memory: {
          version: 1,
          intent: "data_question",
          question: "Pergunta",
          answerSummary: "Resposta",
          relevantViews: ["Usuario"],
          queries: [{ sql: "SELECT 1" }],
        },
      }),
    ).toBeNull();
  });
});
