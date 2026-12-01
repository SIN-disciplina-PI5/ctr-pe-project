import { describe, expect, it } from "@jest/globals";
import { validateQuerySemantics } from "./query-semantic-validator.js";

describe("validateQuerySemantics", () => {
  it("exige ativo true ao contar ativos", () => {
    expect(
      validateQuerySemantics(
        "Quantos ativos existem nesta empresa?",
        `SELECT COUNT(*)::int AS "total" FROM ai."Ativo" LIMIT 1`,
      ),
    ).toContain(
      "Total de ativos deve considerar somente registros com ativo = true.",
    );
  });

  it("aceita a contagem de ativos cadastralmente ativos", () => {
    expect(
      validateQuerySemantics(
        "Quantos ativos existem nesta empresa?",
        `SELECT COUNT(*)::int AS "total" FROM ai."Ativo" WHERE "ativo" = true LIMIT 1`,
      ),
    ).toEqual([]);
  });

  it("permite incluir inativos quando a pergunta pede explicitamente", () => {
    expect(
      validateQuerySemantics(
        "Quantos ativos existem, incluindo os inativos?",
        `SELECT COUNT(*)::int AS "total" FROM ai."Ativo" LIMIT 1`,
      ),
    ).toEqual([]);
  });

  it("não confunde custo total por ativo com contagem total de ativos", () => {
    expect(
      validateQuerySemantics(
        "Apresente o custo total de ordens de serviço por ativo.",
        `SELECT a."codigo", SUM(o."custoTotal") AS "custoTotal" FROM ai."OrdemServico" o INNER JOIN ai."Ativo" a ON a."id" = o."ativoId" GROUP BY a."codigo" LIMIT 100`,
      ),
    ).toEqual([]);
  });

  it("rejeita indisponibilidade definida como diferente de disponível", () => {
    expect(
      validateQuerySemantics(
        "Quais ativos estão indisponíveis?",
        `SELECT "codigo" FROM ai."Ativo" WHERE "ativo" = true AND "status" <> 'DISPONIVEL' LIMIT 100`,
      ),
    ).toContain(
      "Ativos indisponíveis devem usar exatamente os status PARADO, EM_MANUTENCAO e AGUARDANDO_PECA.",
    );
  });

  it("aceita a definição oficial de indisponibilidade", () => {
    expect(
      validateQuerySemantics(
        "Quais ativos estão indisponíveis?",
        `SELECT "codigo" FROM ai."Ativo" WHERE "ativo" = true AND "status" IN ('PARADO', 'EM_MANUTENCAO', 'AGUARDANDO_PECA') LIMIT 100`,
      ),
    ).toEqual([]);
  });
});
