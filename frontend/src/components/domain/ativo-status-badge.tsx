import { View } from "react-native";

import { Text } from "@/components/ui/text";
import type { StatusAtivo } from "@/features/ativos/ativos.types";

const STATUS_ATIVO_LABEL: Record<StatusAtivo, string> = {
  DISPONIVEL: "Disponível",
  EM_USO: "Em uso",
  PARADO: "Parado",
  EM_MANUTENCAO: "Em manutenção",
  AGUARDANDO_PECA: "Aguardando peça",
  DESATIVADO: "Desativado",
};

type EstiloBadge = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILO_EM_USO: EstiloBadge = {
  backgroundColor: "#F4F4F5",
  borderColor: "#D4D4D8",
  textColor: "#27272A",
};

const ESTILO_DESATIVADO: EstiloBadge = {
  backgroundColor: "#E4E4E7",
  borderColor: "#A1A1AA",
  textColor: "#18181B",
};

const ESTILO_AGUARDANDO_PECA: EstiloBadge = {
  backgroundColor: "#FFEDD5",
  borderColor: "#FDBA74",
  textColor: "#7C2D12",
};

const ESTILO_DISPONIVEL: EstiloBadge = {
  backgroundColor: "#DCFCE7",
  borderColor: "#86EFAC",
  textColor: "#14532D",
};

const ESTILO_ALERTA_CRITICO: EstiloBadge = {
  backgroundColor: "#FEE2E2",
  borderColor: "#FCA5A5",
  textColor: "#7F1D1D",
};

function obterEstiloStatusAtivo(status: StatusAtivo): EstiloBadge {
  switch (status) {
    case "EM_USO":
      return ESTILO_EM_USO;
    case "DESATIVADO":
      return ESTILO_DESATIVADO;
    case "AGUARDANDO_PECA":
      return ESTILO_AGUARDANDO_PECA;
    case "DISPONIVEL":
      return ESTILO_DISPONIVEL;
    case "PARADO":
    case "EM_MANUTENCAO":
      return ESTILO_ALERTA_CRITICO;
    default:
      return ESTILO_EM_USO;
  }
}

type AtivoStatusBadgeProps = {
  status: StatusAtivo;
};

export function AtivoStatusBadge({ status }: AtivoStatusBadgeProps) {
  const { backgroundColor, borderColor, textColor } =
    obterEstiloStatusAtivo(status);

  return (
    <View
      style={{ backgroundColor, borderColor }}
      className="self-start rounded-none border px-2.5 py-1"
    >
      <Text
        style={{ color: textColor }}
        className="rounded-none text-xs font-extrabold uppercase tracking-wider"
      >
        {STATUS_ATIVO_LABEL[status] ?? status}
      </Text>
    </View>
  );
}