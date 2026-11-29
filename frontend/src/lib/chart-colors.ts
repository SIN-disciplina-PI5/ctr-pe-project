const PALETA_CONTRASTE = [
  "#d65a15", // Laranja institucional (brand)
  "#18181B", // Preto carvão (zinc-900)
  "#64748B", // Ardósia médio (slate-500)
  "#9A3412", // Cobre/terracota escuro (orange-800)
  "#A1A1AA", // Cinza claro (zinc-400)
  "#334155", // Ardósia escuro (slate-700)
];

const CORES_POR_ROTULO: Record<string, string> = {
  // Status de ativos — variação clara entre os estados
  "Em uso": "#d65a15",        // Laranja queimado (brand)
  Disponivel: "#15803D",      // Verde escuro
  Disponível: "#15803D",      // Verde escuro
  Parado: "#B91C1C",          // Vermelho escuro
  "Aguardando peca": "#1D4ED8", // Azul fechado
  "Aguardando peça": "#1D4ED8", // Azul fechado
  Desativado: "#475569",      // Ardósia/grafite

  // Tipos de O.S.
  Corretiva: "#d65a15",
  Preventiva: "#18181B",
  Inspecao: "#64748B",
  Inspeção: "#64748B",

  // Criticidade e Prioridade
  Critica: "#991B1B",
  Crítica: "#991B1B",
  Alta: "#d65a15",
  Media: "#475569",
  Média: "#475569",
  Baixa: "#94A3B8",
};

export function corDoRotulo(rotulo: string, indice = 0): string {
  return (
    CORES_POR_ROTULO[rotulo] ??
    PALETA_CONTRASTE[indice % PALETA_CONTRASTE.length]
  );
}