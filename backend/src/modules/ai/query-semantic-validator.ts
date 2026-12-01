function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function queriesAssets(sql: string): boolean {
  return /ai\."Ativo"/i.test(sql);
}

function filtersActiveAssets(sql: string): boolean {
  return /(?:"[A-Za-z_][A-Za-z0-9_]*"\s*\.\s*)?"ativo"\s*=\s*true\b/i.test(
    sql,
  );
}

function asksForAssetTotal(question: string): boolean {
  const normalized = normalize(question);
  const asksForCount =
    /\b(quantos|quantidade|numero)\b/.test(normalized) ||
    /\btotal\s+(?:de\s+)?ativos?\b/.test(normalized) ||
    /\bativos?\s+(?:no\s+)?total\b/.test(normalized);

  return (
    asksForCount &&
    /\bativos?\b/.test(normalized) &&
    !/\b(inativos?|desativados?)\b/.test(normalized)
  );
}

function asksForUnavailableAssets(question: string): boolean {
  const normalized = normalize(question);
  return /\bativos?\b/.test(normalized) && /\bindisponiv/.test(normalized);
}

export function validateQuerySemantics(
  question: string,
  sql: string,
): readonly string[] {
  if (!queriesAssets(sql)) return [];

  const violations: string[] = [];

  if (asksForAssetTotal(question) && !filtersActiveAssets(sql)) {
    violations.push(
      "Total de ativos deve considerar somente registros com ativo = true.",
    );
  }

  if (asksForUnavailableAssets(question)) {
    if (!filtersActiveAssets(sql)) {
      violations.push(
        "Ativos indisponíveis devem considerar somente registros com ativo = true.",
      );
    }

    const requiredStatuses = [
      "'PARADO'",
      "'EM_MANUTENCAO'",
      "'AGUARDANDO_PECA'",
    ];
    if (
      requiredStatuses.some(
        (status) => !sql.toUpperCase().includes(status),
      ) ||
      /'(?:DISPONIVEL|EM_USO|DESATIVADO)'/i.test(sql)
    ) {
      violations.push(
        "Ativos indisponíveis devem usar exatamente os status PARADO, EM_MANUTENCAO e AGUARDANDO_PECA.",
      );
    }
  }

  return violations;
}
