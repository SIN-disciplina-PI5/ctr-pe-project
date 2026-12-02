import { ActivityIndicator, View } from "react-native";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { usePrevisaoRupturaMaterial } from "./materiais.hooks";
import type { NivelRiscoRuptura } from "./materiais.types";

const RISCO_LABEL: Record<NivelRiscoRuptura, string> = {
  RUPTURA_IMINENTE: "Ruptura iminente (<= 7d)",
  ATENCAO_RUPTURA: "Atenção ruptura (<= 15d)",
  ABAIXO_MINIMO: "Abaixo do mínimo",
  SAUDAVEL: "Cobertura saudável",
  SEM_CONSUMO_RECENTE: "Sem consumo recente",
};

type EstiloRisco = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILO_ALERTA: EstiloRisco = {
  backgroundColor: "#FEE2E2",
  borderColor: "#FCA5A5",
  textColor: "#7F1D1D",
};

const ESTILO_SEGURO: EstiloRisco = {
  backgroundColor: "#DCFCE7",
  borderColor: "#86EFAC",
  textColor: "#14532D",
};

const ESTILO_NEUTRO: EstiloRisco = {
  backgroundColor: "#F4F4F5",
  borderColor: "#D4D4D8",
  textColor: "#27272A",
};

function obterEstiloRisco(risco: NivelRiscoRuptura): EstiloRisco {
  switch (risco) {
    case "RUPTURA_IMINENTE":
    case "ATENCAO_RUPTURA":
    case "ABAIXO_MINIMO":
      return ESTILO_ALERTA;
    case "SAUDAVEL":
      return ESTILO_SEGURO;
    case "SEM_CONSUMO_RECENTE":
    default:
      return ESTILO_NEUTRO;
  }
}

export function MaterialPrevisaoRupturaCard({ materialId }: { materialId: string }) {
  const { data: previsao, isLoading, isError } =
    usePrevisaoRupturaMaterial(materialId);

  if (isLoading) {
    return (
      <Card className="mt-6 rounded-none border-zinc-300 bg-white">
        <CardContent className="py-4">
          <ActivityIndicator size="small" />
        </CardContent>
      </Card>
    );
  }

  if (isError || !previsao) {
    return (
      <Card className="mt-6 rounded-none border-zinc-300 bg-white">
        <CardContent className="py-4">
          <Text className="text-sm font-semibold text-zinc-700">
            Não foi possível calcular a previsão de ruptura deste material.
          </Text>
        </CardContent>
      </Card>
    );
  }

  const estiloRisco = obterEstiloRisco(previsao.risco);

  return (
    <Card className="mt-6 rounded-none border-zinc-300 bg-white">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-lg font-extrabold text-zinc-950">
          Previsão de Ruptura de Estoque
        </CardTitle>
        <View
          style={{
            backgroundColor: estiloRisco.backgroundColor,
            borderColor: estiloRisco.borderColor,
          }}
          className="self-start rounded-none border px-2.5 py-1"
        >
          <Text
            style={{ color: estiloRisco.textColor }}
            className="rounded-none text-xs font-extrabold uppercase tracking-wider"
          >
            {RISCO_LABEL[previsao.risco]}
          </Text>
        </View>
      </CardHeader>
      <CardContent className="gap-2">
        <Text className="text-sm font-semibold text-zinc-800">
          Consumo médio mensal: {previsao.consumoMedioMensal} {previsao.unidade}/mês ({previsao.consumoMedioDiario} {previsao.unidade}/dia)
        </Text>
        <Text className="text-sm font-bold text-zinc-950">
          {previsao.diasParaRuptura !== null
            ? `Ruptura prevista em ${previsao.diasParaRuptura} dia(s)`
            : "Sem consumo registrado nos últimos 90 dias para estimar ruptura"}
        </Text>
        {previsao.sugestaoReposicao > 0 ? (
          <View className="mt-1 rounded-none border border-zinc-300 bg-zinc-50 p-3">
            <Text variant="small" className="text-sm font-semibold text-zinc-800">
              Sugestão de reposição (cobertura de 60 dias + mínimo):{" "}
              <Text className="font-extrabold text-zinc-950">
                +{previsao.sugestaoReposicao} {previsao.unidade}
              </Text>
            </Text>
          </View>
        ) : null}
      </CardContent>
    </Card>
  );
}