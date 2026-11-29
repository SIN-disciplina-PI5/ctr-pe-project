import { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Clock, Package, Timer, Wallet } from "lucide-react-native";

import { BotaoAtualizar } from "@/components/charts/botao-atualizar";
import { ChartCard } from "@/components/charts/chart-card";
import { ChartSkeleton } from "@/components/charts/chart-skeleton";
import { StatCard } from "@/components/charts/stat-card";
import { PermissionRoute } from "@/components/domain/permission-gate";
import { Text } from "@/components/ui/text";
import {
  useDashboardCustos,
  useDashboardMateriais,
  useDashboardResumo,
} from "@/features/dashboard/dashboard.hooks";
import { useAutoRefresh } from "@/hooks/use-auto-refresh";
import { useSelectedEmpresaId } from "@/hooks/use-selected-empresa";
import { cn } from "@/lib/utils";
import { formatBRL, formatMinutos } from "@/lib/formatters";

export default function DesempenhoScreen() {
  return (
    <PermissionRoute permission="costsRead">
      <DesempenhoContent />
    </PermissionRoute>
  );
}

function CardParcelaCusto({
  titulo,
  pct,
  valor,
  corFaixaClass,
  corCardClass,
}: {
  titulo: string;
  pct: number;
  valor: string;
  corFaixaClass: string;
  corCardClass: string;
}) {
  return (
    <View
      className={cn(
        "min-w-[240px] flex-1 justify-between gap-4 rounded-none border p-4",
        corCardClass,
      )}
    >
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="text-sm font-bold uppercase tracking-wider text-zinc-700">
          {titulo}
        </Text>
        <Text className="text-4xl font-bold text-zinc-950">{pct}%</Text>
      </View>

      <Text className="text-2xl font-bold text-zinc-950">{valor}</Text>

      <View className="h-3 w-full overflow-hidden rounded-none border border-zinc-300/80 bg-white">
        <View
          style={{ width: `${Math.max(pct, pct > 0 ? 4 : 0)}%` }}
          className={cn("h-full rounded-none", corFaixaClass)}
        />
      </View>
    </View>
  );
}

function DesempenhoContent() {
  const empresaId = useSelectedEmpresaId();
  const params = useMemo(
    () => ({ empresaId: empresaId ?? undefined }),
    [empresaId],
  );

  const resumo = useDashboardResumo(params);
  const custos = useDashboardCustos(params);
  const materiais = useDashboardMateriais(params);

  function atualizar() {
    resumo.refetch();
    custos.refetch();
    materiais.refetch();
  }

  useAutoRefresh(atualizar);

  const isLoading = resumo.isLoading || custos.isLoading || materiais.isLoading;
  const isError = resumo.isError || custos.isError || materiais.isError;
  const atualizando =
    resumo.isRefetching || custos.isRefetching || materiais.isRefetching;
  const ultima = Math.max(
    resumo.dataUpdatedAt ?? 0,
    custos.dataUpdatedAt ?? 0,
    materiais.dataUpdatedAt ?? 0,
  );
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
            Não foi possível buscar os dados de desempenho.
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

  const indicadores = resumo.data?.indicadores;
  const materiaisCriticos = materiais.data?.materiaisCriticos ?? [];
  const osAtrasadas = indicadores?.osAtrasadas ?? 0;

  const custoMateriais = custos.data?.custoMateriais ?? 0;
  const custoMaoObra = custos.data?.custoMaoObra ?? 0;
  const somaCustos = custoMateriais + custoMaoObra;
  const pctMateriais =
    somaCustos > 0 ? Math.round((custoMateriais / somaCustos) * 100) : 0;
  const pctMaoObra = somaCustos > 0 ? Math.max(0, 100 - pctMateriais) : 0;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="min-h-full w-full"
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={atualizar} />
      }
    >
      <View className="w-full flex-1">
        <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
          <View className="justify-center">
            <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
              Desempenho e custos
            </Text>
            <Text className="mt-1 text-sm font-normal text-zinc-700">
              Visão financeira e de disponibilidade da operação.
            </Text>
          </View>
          <BotaoAtualizar
            onPress={atualizar}
            carregando={atualizando}
            atualizadoEm={atualizadoEm}
          />
        </View>

        <View className="w-full flex-1 gap-4 px-5 py-5 md:px-6 lg:gap-5">
          <View className="flex-row flex-wrap gap-4">
            <StatCard
              label="Custo total"
              value={formatBRL(indicadores?.custoTotal ?? 0)}
              icon={Wallet}
            />
            <StatCard
              label="O.S. atrasadas"
              value={osAtrasadas}
              icon={Clock}
              alerta={osAtrasadas > 0}
            />
            <StatCard
              label="Tempo médio parado"
              value={formatMinutos(indicadores?.tempoMedioParadoMinutos ?? 0)}
              icon={Timer}
            />
            <StatCard
              label="Materiais críticos"
              value={materiaisCriticos.length}
              icon={Package}
              alerta={materiaisCriticos.length > 0}
            />
          </View>

          <ChartCard
            title="Composição de custos"
            subtitle="Comparativo direto entre materiais e mão de obra"
          >
            <View className="gap-4">
              {somaCustos <= 0 ? (
                <Text className="text-sm font-normal text-zinc-700">
                  Sem custos registrados para exibir.
                </Text>
              ) : (
                <View className="flex-row flex-wrap gap-4">
                  <CardParcelaCusto
                    titulo="Materiais"
                    pct={pctMateriais}
                    valor={formatBRL(custoMateriais)}
                    corFaixaClass="bg-brand"
                    corCardClass="border-orange-200 bg-orange-50"
                  />

                  <CardParcelaCusto
                    titulo="Mão de obra"
                    pct={pctMaoObra}
                    valor={formatBRL(custoMaoObra)}
                    corFaixaClass="bg-zinc-900"
                    corCardClass="border-zinc-300 bg-zinc-100"
                  />

                  <View className="min-w-[240px] flex-1 justify-between gap-4 rounded-none border border-zinc-300 bg-white p-4">
                    <Text className="text-sm font-bold uppercase tracking-wider text-zinc-700">
                      Total apurado
                    </Text>
                    <Text className="text-2xl font-bold text-zinc-950">
                      {formatBRL(custos.data?.custoTotal ?? somaCustos)}
                    </Text>
                    <Text className="text-sm font-normal text-zinc-600">
                      Soma de materiais e mão de obra
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </ChartCard>

          <ChartCard title="Materiais com estoque crítico">
            <View className="gap-3">
              {materiaisCriticos.length === 0 ? (
                <Text className="text-sm font-normal text-zinc-700">
                  Nenhum material com estoque baixo.
                </Text>
              ) : (
                materiaisCriticos.map((material) => (
                  <View
                    key={material.id}
                    className="flex-row flex-wrap items-center justify-between gap-2 rounded-none border border-zinc-300 border-l-[3px] border-l-brand bg-zinc-50 px-4 py-3"
                  >
                    <View className="flex-1 pr-3">
                      <Text className="text-sm font-bold text-zinc-950">
                        {material.codigo} - {material.nome}
                      </Text>
                      <Text className="mt-0.5 text-sm font-normal text-zinc-700">
                        Estoque: {material.estoqueAtual} / Mínimo:{" "}
                        {material.estoqueMinimo}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </ChartCard>
        </View>
      </View>
    </ScrollView>
  );
}