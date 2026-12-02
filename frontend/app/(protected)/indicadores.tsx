import { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Boxes, ClipboardList } from "lucide-react-native";

import type { BarDatum } from "@/components/charts/bar-chart";
import { BotaoAtualizar } from "@/components/charts/botao-atualizar";
import { ChartCard } from "@/components/charts/chart-card";
import { ChartSkeleton } from "@/components/charts/chart-skeleton";
import { StatCard } from "@/components/charts/stat-card";
import { Text } from "@/components/ui/text";
import {
  useDashboardAtivos,
  useDashboardOrdensServico,
} from "@/features/dashboard/dashboard.hooks";
import { useAutoRefresh } from "@/hooks/use-auto-refresh";
import { useSelectedEmpresaId } from "@/hooks/use-selected-empresa";
import { corDoRotulo } from "@/lib/chart-colors";
import { formatRotulo } from "@/lib/formatters";

const CARD_TITLE_CLASS =
  "text-xl font-bold uppercase tracking-wide text-zinc-950";

function ajustarCorEscura(cor: string, label: string): string {
  const normalizado = label.toLowerCase();
  const hex = cor.trim().toLowerCase();

  if (
    normalizado.includes("dispon") ||
    normalizado.includes("verde") ||
    hex.includes("22c55e") ||
    hex.includes("16a34a") ||
    hex.includes("10b981") ||
    hex.includes("059669") ||
    hex.includes("4ade80") ||
    hex.includes("86efac")
  ) {
    return "#14532D";
  }

  if (
    normalizado.includes("aguard") ||
    normalizado.includes("azul") ||
    normalizado.includes("peça") ||
    normalizado.includes("peca") ||
    hex.includes("3b82f6") ||
    hex.includes("2563eb") ||
    hex.includes("60a5fa") ||
    hex.includes("93c5fd") ||
    hex.includes("0284c7") ||
    hex.includes("0ea5e9")
  ) {
    return "#1E3A8A";
  }

  return cor;
}

function BarrasProporcionais({
  data,
  emptyMessage = "Sem dados para exibir.",
}: {
  data: BarDatum[];
  emptyMessage?: string;
}) {
  const total = data.reduce((soma, item) => soma + item.value, 0);

  if (data.length === 0 || total === 0) {
    return (
      <Text className="text-base font-normal text-zinc-700">{emptyMessage}</Text>
    );
  }

  return (
    <View className="gap-5 py-1">
      {data.map((item, indice) => {
        const pct = Math.round((item.value / total) * 100);
        const corBase = corDoRotulo(item.label, indice);
        const cor = ajustarCorEscura(corBase, item.label);

        return (
          <View key={item.label} className="gap-2.5">
            <View className="flex-row items-baseline justify-between gap-3">
              <View className="flex-row items-center gap-3">
                <View
                  style={{ width: 15, height: 15, backgroundColor: cor }}
                  className="rounded-none"
                />
                <Text className="text-lg font-bold text-zinc-900">
                  {item.label}
                </Text>
              </View>

              <Text className="text-xl font-bold text-zinc-950">
                {item.value}{" "}
                <Text className="text-base font-semibold text-zinc-600">
                  ({pct}%)
                </Text>
              </Text>
            </View>

            <View className="h-7 w-full overflow-hidden rounded-none border border-zinc-300 bg-zinc-100">
              <View
                style={{
                  width: `${Math.max(pct, item.value > 0 ? 4 : 0)}%`,
                  backgroundColor: cor,
                }}
                className="h-full rounded-none"
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function IndicadoresScreen() {
  const empresaId = useSelectedEmpresaId();
  const params = useMemo(
    () => ({ empresaId: empresaId ?? undefined }),
    [empresaId],
  );

  const ativos = useDashboardAtivos(params);
  const ordens = useDashboardOrdensServico(params);

  function atualizar() {
    ativos.refetch();
    ordens.refetch();
  }

  useAutoRefresh(atualizar);

  const isLoading = ativos.isLoading || ordens.isLoading;
  const isError = ativos.isError || ordens.isError;
  const atualizando = ativos.isRefetching || ordens.isRefetching;
  const ultima = Math.max(ativos.dataUpdatedAt ?? 0, ordens.dataUpdatedAt ?? 0);
  const atualizadoEm = ultima > 0 ? new Date(ultima) : null;

  if (isLoading) {
    return (
      <View className="flex-1 bg-background p-5 md:p-6">
        <ChartSkeleton />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <View className="w-full max-w-md items-center rounded-none border border-zinc-300 border-t-[3px] border-t-brand bg-white p-6">
          <Text className="text-xl font-bold uppercase tracking-wide text-zinc-950">
            Erro ao carregar
          </Text>
          <Text className="mt-2 text-center text-sm font-normal text-zinc-700">
            Não foi possível buscar os indicadores.
          </Text>
          <Pressable
            onPress={atualizar}
            className="mt-5 h-10 items-center justify-center rounded-none border border-brand bg-brand px-5 hover:bg-brand/90 active:bg-brand/80"
          >
            <Text className="text-xs font-bold uppercase tracking-wider text-white">
              Tentar novamente
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const porStatus: BarDatum[] = (ativos.data?.ativosPorStatus ?? []).map((i) => ({
    label: formatRotulo(i.status),
    value: i.quantidade,
  }));
  const porCriticidade: BarDatum[] = (ativos.data?.ativosPorCriticidade ?? []).map(
    (i) => ({ label: formatRotulo(i.criticidade), value: i.quantidade }),
  );
  const porPrioridade: BarDatum[] = (ordens.data?.osPorPrioridade ?? []).map(
    (i) => ({ label: formatRotulo(i.prioridade), value: i.quantidade }),
  );
  const porTipo: BarDatum[] = (ordens.data?.osPorTipo ?? []).map((i) => ({
    label: formatRotulo(i.tipo),
    value: i.quantidade,
  }));

  const totalAtivos = porStatus.reduce((soma, i) => soma + i.value, 0);
  const totalOs = porPrioridade.reduce((soma, i) => soma + i.value, 0);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="min-h-full w-full"
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={atualizar} />
      }
    >
      <View className="w-full flex-1">
        <View className="min-h-[88px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
          <View className="justify-center">
            <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
              Indicadores
            </Text>
            <Text className="mt-1 text-sm font-normal text-zinc-700">
              Distribuição de ativos e ordens de serviço.
            </Text>
          </View>
          <BotaoAtualizar
            onPress={atualizar}
            carregando={atualizando}
            atualizadoEm={atualizadoEm}
          />
        </View>

        <View className="w-full flex-1 gap-5 px-5 py-5 md:px-6">
          <View className="flex-row flex-wrap gap-4">
            <StatCard label="Ativos cadastrados" value={totalAtivos} icon={Boxes} />
            <StatCard label="Ordens de serviço" value={totalOs} icon={ClipboardList} />
          </View>

          <View className="flex-row flex-wrap gap-5">
            <View className="min-w-[340px] flex-1">
              <ChartCard
                title={
                  <Text className={CARD_TITLE_CLASS}>Ativos por status</Text>
                }
                subtitle={`Situação atual · ${totalAtivos} ativos`}
              >
                <BarrasProporcionais data={porStatus} />
              </ChartCard>
            </View>

            <View className="min-w-[340px] flex-1">
              <ChartCard
                title={
                  <Text className={CARD_TITLE_CLASS}>O.S. por tipo</Text>
                }
                subtitle={`Tipos de manutenção · ${totalOs} ordens`}
              >
                <BarrasProporcionais data={porTipo} />
              </ChartCard>
            </View>
          </View>

          <View className="flex-row flex-wrap gap-5">
            <View className="min-w-[340px] flex-1">
              <ChartCard
                title={
                  <Text className={CARD_TITLE_CLASS}>Ativos por criticidade</Text>
                }
                subtitle="Distribuição por severidade"
              >
                <BarrasProporcionais data={porCriticidade} />
              </ChartCard>
            </View>

            <View className="min-w-[340px] flex-1">
              <ChartCard
                title={
                  <Text className={CARD_TITLE_CLASS}>O.S. por prioridade</Text>
                }
                subtitle="Distribuição por urgência"
              >
                <BarrasProporcionais data={porPrioridade} />
              </ChartCard>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}