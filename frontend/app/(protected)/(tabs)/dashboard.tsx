import { router } from "expo-router";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";

import { ChartCard } from "@/components/charts/chart-card";
import { GaugeChart } from "@/components/charts/gauge-chart";
import { StatCard } from "@/components/charts/stat-card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { PRIORIDADE_OS_LABEL, STATUS_OS_LABEL } from "@/constants/status";
import { useAlertas } from "@/features/alertas/alertas.hooks";
import { useAtivos } from "@/features/ativos/ativos.hooks";
import {
  useDashboardAtivos,
  useDashboardMateriais,
  useDashboardOrdensServico,
  useDashboardResumo,
} from "@/features/dashboard/dashboard.hooks";
import { useOrdensServico } from "@/features/ordens-servico/ordens-servico.hooks";
import { useParadas } from "@/features/paradas/paradas.hooks";
import { useSelectedEmpresaId } from "@/hooks/use-selected-empresa";
import { cn } from "@/lib/utils";

const DASHBOARD_QUERY_OPTIONS = { refetchInterval: 45_000 };
const AVAILABILITY_PERIODS = [7, 30, 90] as const;

type DistribuicaoTone = "destaque" | "grafite" | "neutro";

type DistribuicaoItem = {
  label: string;
  value: number;
  tone?: DistribuicaoTone;
};

function getBarColorClass(tone?: DistribuicaoTone) {
  switch (tone) {
    case "destaque":
      return "bg-[#d65a15]";
    case "grafite":
      return "bg-zinc-800";
    default:
      return "bg-zinc-500";
  }
}

function getValueColorClass(tone?: DistribuicaoTone) {
  switch (tone) {
    case "destaque":
      return "text-[#d65a15]";
    case "grafite":
      return "text-zinc-950";
    default:
      return "text-zinc-700";
  }
}

function resolveAtivoStatusTone(status: string): DistribuicaoTone {
  const normalized = status.toUpperCase();
  if (normalized.includes("PARAD")) return "destaque";
  if (
    normalized.includes("USO") ||
    normalized.includes("OPER") ||
    normalized.includes("DISPON")
  ) {
    return "grafite";
  }
  return "neutro";
}

function resolveOsStatusTone(status: string): DistribuicaoTone {
  const normalized = status.toUpperCase();
  if (normalized.includes("ATRAS") || normalized.includes("ABERT")) {
    return "destaque";
  }
  if (
    normalized.includes("EXEC") ||
    normalized.includes("ENCERR") ||
    normalized.includes("CONCL")
  ) {
    return "grafite";
  }
  return "neutro";
}

function resolvePrioridadeTone(prioridade: string): DistribuicaoTone {
  const normalized = prioridade.toUpperCase();
  if (
    normalized.includes("CRIT") ||
    normalized.includes("URG") ||
    normalized.includes("ALTA")
  ) {
    return "destaque";
  }
  if (normalized.includes("MED")) return "grafite";
  return "neutro";
}

function ListaVazia({ texto }: { texto: string }) {
  return <Text className="text-base font-normal text-zinc-600">{texto}</Text>;
}

function SecaoExpansivel({
  titulo,
  subtitulo,
  quantidade,
  destaqueQuandoComItens = false,
  defaultOpen = false,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  quantidade: number;
  destaqueQuandoComItens?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [aberta, setAberta] = useState(defaultOpen);
  const [cardHovered, setCardHovered] = useState(false);
  const [verListaHovered, setVerListaHovered] = useState(false);
  const temDestaque = destaqueQuandoComItens && quantidade > 0;

  return (
    <View
      className={cn(
        "w-full rounded-none border transition-colors",
        cardHovered
          ? "border-orange-300 bg-orange-50"
          : "border-zinc-300 bg-white",
      )}
    >
      <Pressable
        onPress={() => setAberta((prev) => !prev)}
        onHoverIn={() => setCardHovered(true)}
        onHoverOut={() => {
          setCardHovered(false);
          setVerListaHovered(false);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberta }}
        className="flex-row items-center justify-between gap-4 px-5 py-4"
      >
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-2.5">
            <Text className="text-base font-bold uppercase tracking-wider text-zinc-950">
              {titulo}
            </Text>
            <Badge
              className={cn(
                "rounded-none border px-2.5 py-0.5",
                temDestaque
                  ? "border-brand bg-brand"
                  : "border-zinc-300 bg-zinc-100",
              )}
            >
              <Text
                className={cn(
                  "text-xs font-bold",
                  temDestaque ? "text-white" : "text-zinc-800",
                )}
              >
                {quantidade}
              </Text>
            </Badge>
          </View>
          {subtitulo ? (
            <Text className="text-xs font-normal text-zinc-600">
              {subtitulo}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => setAberta((prev) => !prev)}
          onHoverIn={() => setVerListaHovered(true)}
          onHoverOut={() => setVerListaHovered(false)}
          className="flex-row items-center gap-2 px-2 py-1"
        >
          <Text
            className={cn(
              "text-sm font-semibold text-zinc-800",
              verListaHovered && "underline",
            )}
          >
            {aberta ? "Recolher" : "Ver lista"}
          </Text>
          <Icon
            as={aberta ? ChevronUp : ChevronDown}
            size={20}
            className="text-zinc-800"
          />
        </Pressable>
      </Pressable>

      {aberta ? (
        <View
          className={cn(
            "border-t p-5",
            cardHovered ? "border-orange-300" : "border-zinc-300",
          )}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}

function LinhaItem({
  titulo,
  detalhe,
  badge,
  badgeVariant = "secondary",
  onPress,
}: {
  titulo: string;
  detalhe: string;
  badge: string;
  badgeVariant?: "secondary" | "destructive" | "default";
  onPress: () => void;
}) {
  const isDestaque = badgeVariant === "destructive";

  return (
    <Pressable
      onPress={onPress}
      className="rounded-none border border-zinc-300 bg-zinc-50 px-4 py-3.5 hover:bg-zinc-100 active:bg-zinc-200"
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text
          numberOfLines={1}
          className="flex-1 text-base font-bold text-zinc-950"
        >
          {titulo}
        </Text>
        <Badge
          variant={isDestaque ? "default" : badgeVariant}
          className={cn(
            "rounded-none border px-2.5 py-1",
            isDestaque ? "border-brand bg-brand" : "border-zinc-300 bg-zinc-200",
          )}
        >
          <Text
            className={cn(
              "rounded-none text-xs font-bold uppercase tracking-wider",
              isDestaque ? "text-white" : "text-zinc-900",
            )}
          >
            {badge}
          </Text>
        </Badge>
      </View>
      <Text
        numberOfLines={1}
        className="mt-1 text-xs font-normal text-zinc-600"
      >
        {detalhe}
      </Text>
    </Pressable>
  );
}

function DistribuicaoCard({
  title,
  items,
}: {
  title: string;
  items: DistribuicaoItem[];
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <ChartCard title={title}>
      <View className="gap-3.5">
        {items.length === 0 ? (
          <ListaVazia texto="Nenhum dado disponível." />
        ) : (
          items.map((item) => {
            const widthPct = Math.round((item.value / maxVal) * 100);
            return (
              <View
                key={item.label}
                className="rounded-none border border-zinc-300 bg-zinc-50 px-4 py-4"
              >
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-base font-bold text-zinc-900">
                    {item.label}
                  </Text>
                  <Text
                    className={cn(
                      "text-lg font-bold",
                      getValueColorClass(item.tone),
                    )}
                  >
                    {item.value}
                  </Text>
                </View>
                <View className="mt-2.5 h-3 w-full overflow-hidden rounded-none bg-zinc-200">
                  <View
                    style={{ width: `${widthPct}%` }}
                    className={cn("h-full", getBarColorClass(item.tone))}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </ChartCard>
  );
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatElapsedTime(startedAt: string) {
  const elapsedMinutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(startedAt).getTime()) / 60_000),
  );
  const days = Math.floor(elapsedMinutes / 1_440);
  const hours = Math.floor((elapsedMinutes % 1_440) / 60);
  const minutes = elapsedMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}min`;
  return `${minutes}min`;
}

export default function DashboardScreen() {
  const empresaId = useSelectedEmpresaId();
  const [availabilityPeriodDays, setAvailabilityPeriodDays] = useState(30);

  const params = useMemo(
    () => ({ empresaId: empresaId ?? undefined }),
    [empresaId],
  );

  const resumo = useDashboardResumo(params, DASHBOARD_QUERY_OPTIONS);
  const dashboardAtivos = useDashboardAtivos(params, DASHBOARD_QUERY_OPTIONS);
  const dashboardOrdens = useDashboardOrdensServico(
    params,
    DASHBOARD_QUERY_OPTIONS,
  );
  const dashboardMateriais = useDashboardMateriais(
    params,
    DASHBOARD_QUERY_OPTIONS,
  );
  const ativos = useAtivos(
    { empresaId: empresaId ?? undefined },
    DASHBOARD_QUERY_OPTIONS,
  );
  const ordensServico = useOrdensServico(params, DASHBOARD_QUERY_OPTIONS);
  const alertasRecentes = useAlertas(
    { empresaId: empresaId ?? undefined, status: "ABERTO" },
    DASHBOARD_QUERY_OPTIONS,
  );
  const paradas = useParadas(
    { empresaId: empresaId ?? undefined },
    DASHBOARD_QUERY_OPTIONS,
  );

  const isLoading =
    resumo.isLoading ||
    dashboardAtivos.isLoading ||
    dashboardOrdens.isLoading ||
    dashboardMateriais.isLoading ||
    ativos.isLoading ||
    ordensServico.isLoading ||
    alertasRecentes.isLoading ||
    paradas.isLoading;
  const isError =
    resumo.isError ||
    dashboardAtivos.isError ||
    dashboardOrdens.isError ||
    dashboardMateriais.isError ||
    ativos.isError ||
    ordensServico.isError ||
    alertasRecentes.isError ||
    paradas.isError;

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <ActivityIndicator color="#18181B" />
        <Text className="mt-3 text-base font-normal text-zinc-900">
          Carregando painel operacional...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="text-xl font-bold text-zinc-950">
          Erro ao carregar dashboard
        </Text>
        <Text className="mt-2 text-center font-normal text-zinc-700">
          Não foi possível obter os dados de manutenção.
        </Text>
      </View>
    );
  }

  const indicadores = resumo.data?.indicadores;
  const ativosTotais =
    dashboardAtivos.data?.ativosPorStatus.reduce(
      (acc, item) => acc + item.quantidade,
      0,
    ) ?? 0;
  const materiaisCriticos = dashboardMateriais.data?.materiaisCriticos ?? [];
  const ativosDaEmpresa = ativos.data ?? [];
  const paradasDaEmpresa = paradas.data ?? [];
  const ordens = ordensServico.data ?? [];
  const listaAtivosParados = ativosDaEmpresa
    .filter((ativo) => ativo.status === "PARADO")
    .slice(0, 5);
  const listaOrdensCriticas = ordens
    .filter(
      (ordem) =>
        ordem.prioridade === "CRITICA" &&
        ordem.status !== "ENCERRADA" &&
        ordem.status !== "CANCELADA",
    )
    .slice(0, 5);
  const listaAlertasRecentes = alertasRecentes.data?.slice(0, 5) ?? [];
  const listaParadasAbertas = paradasDaEmpresa
    .filter((parada) => parada.status === "ABERTA")
    .slice(0, 5);

  const periodoFim = new Date();
  const periodoInicio = new Date(periodoFim);
  periodoInicio.setDate(periodoFim.getDate() - availabilityPeriodDays);

  const quantidadeAtivos = ativosDaEmpresa.filter((ativo) => ativo.ativo).length;
  const totalMinutosPeriodo = availabilityPeriodDays * 24 * 60;
  const tempoParadoPeriodo = paradasDaEmpresa.reduce((total, parada) => {
    if (!parada.impactaDisponibilidade || parada.status === "CANCELADA")
      return total;

    const inicioParada = new Date(parada.inicioEm);
    const fimParada = parada.fimEm ? new Date(parada.fimEm) : periodoFim;
    const inicioIntersecao = new Date(
      Math.max(inicioParada.getTime(), periodoInicio.getTime()),
    );
    const fimIntersecao = new Date(
      Math.min(fimParada.getTime(), periodoFim.getTime()),
    );

    if (fimIntersecao <= inicioIntersecao) return total;
    return (
      total + (fimIntersecao.getTime() - inicioIntersecao.getTime()) / 60_000
    );
  }, 0);
  const capacidadeTotalMinutos = totalMinutosPeriodo * quantidadeAtivos;
  const disponibilidadePercentual =
    capacidadeTotalMinutos > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((capacidadeTotalMinutos - tempoParadoPeriodo) /
              capacidadeTotalMinutos) *
              100,
          ),
        )
      : 0;

  const pctDisponibilidade = Math.round(disponibilidadePercentual);
  const maquinasParadasCount = indicadores?.maquinasParadas ?? 0;
  const pctAtivosOperando =
    ativosTotais > 0
      ? Math.max(
          0,
          Math.round(((ativosTotais - maquinasParadasCount) / ativosTotais) * 100),
        )
      : 100;
  const osAbertasCount = indicadores?.osAbertas ?? 0;
  const osAtrasadasCount = indicadores?.osAtrasadas ?? 0;
  const osAtivasCount = ordens.filter(
    (o) => o.status !== "ENCERRADA" && o.status !== "CANCELADA",
  ).length;
  const baseOs = Math.max(osAtivasCount, osAtrasadasCount);
  const pctOsNoPrazo =
    baseOs > 0
      ? Math.max(0, Math.round(((baseOs - osAtrasadasCount) / baseOs) * 100))
      : 100;

  const ativosPorStatus: DistribuicaoItem[] =
    dashboardAtivos.data?.ativosPorStatus.map((item) => ({
      label: formatEnumLabel(item.status),
      value: item.quantidade,
      tone: resolveAtivoStatusTone(item.status),
    })) ?? [];
  const osPorStatus: DistribuicaoItem[] = Object.entries(
    ordens.reduce<Record<string, number>>((acc, ordem) => {
      acc[ordem.status] = (acc[ordem.status] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([status, quantidade]) => ({
    label: STATUS_OS_LABEL[status as keyof typeof STATUS_OS_LABEL] ?? status,
    value: quantidade,
    tone: resolveOsStatusTone(status),
  }));
  const osPorPrioridade: DistribuicaoItem[] =
    dashboardOrdens.data?.osPorPrioridade.map((item) => ({
      label:
        PRIORIDADE_OS_LABEL[
          item.prioridade as keyof typeof PRIORIDADE_OS_LABEL
        ] ?? item.prioridade,
      value: item.quantidade,
      tone: resolvePrioridadeTone(item.prioridade),
    })) ?? [];

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="justify-center">
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Dashboard
          </Text>
          <Text className="mt-1 text-sm font-semibold text-zinc-600">
            {quantidadeAtivos} ativos monitorados ·{" "}
            {Math.round(tempoParadoPeriodo / 60)}h paradas nos últimos{" "}
            {availabilityPeriodDays} dias
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          {AVAILABILITY_PERIODS.map((days) => {
            const selected = availabilityPeriodDays === days;
            return (
              <Pressable
                key={days}
                onPress={() => setAvailabilityPeriodDays(days)}
                className={cn(
                  "rounded-none border px-4 py-2",
                  selected
                    ? "border-brand bg-brand"
                    : "border-zinc-300 bg-zinc-100 hover:bg-zinc-200",
                )}
              >
                <Text
                  className={cn(
                    "text-sm font-bold",
                    selected ? "text-white" : "text-zinc-900",
                  )}
                >
                  {days}d
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="gap-4 p-5 md:p-6"
      >
        <View className="flex-row flex-wrap gap-3.5">
          <View className="min-w-[270px] flex-1 rounded-none border border-zinc-300 bg-white p-5">
            <Text className="text-base font-bold uppercase tracking-wider text-zinc-950">
              Disponibilidade da Frota
            </Text>
            <View className="mt-4">
              <GaugeChart
                value={pctDisponibilidade}
                target={85}
                label={`${Math.round(tempoParadoPeriodo / 60)}h indisponíveis em ${availabilityPeriodDays}d`}
              />
            </View>
          </View>

          <View className="min-w-[270px] flex-1 rounded-none border border-zinc-300 bg-white p-5">
            <Text className="text-base font-bold uppercase tracking-wider text-zinc-950">
              Ativos em Operação
            </Text>
            <View className="mt-4">
              <GaugeChart
                value={pctAtivosOperando}
                target={95}
                label={`${ativosTotais - maquinasParadasCount} de ${ativosTotais} equipamentos operando`}
              />
            </View>
          </View>

          <View className="min-w-[270px] flex-1 rounded-none border border-zinc-300 bg-white p-5">
            <Text className="text-base font-bold uppercase tracking-wider text-zinc-950">
              Conformidade de Prazo (O.S.)
            </Text>
            <View className="mt-4">
              <GaugeChart
                value={pctOsNoPrazo}
                target={90}
                label={`Tempo médio parado: ${indicadores?.tempoMedioParadoMinutos ?? 0} min`}
              />
            </View>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-3.5">
          <StatCard
            label="Ativos Totais"
            value={ativosTotais}
            className="border-zinc-300 bg-white"
          />
          <StatCard
            label="Máquinas Paradas"
            value={maquinasParadasCount}
            alerta={maquinasParadasCount > 0}
            className={cn(
              maquinasParadasCount > 0
                ? "border-red-300 bg-red-50"
                : "border-zinc-300 bg-white",
            )}
            onPress={() =>
              router.push("/(protected)/(tabs)/ativos?status=PARADO")
            }
          />
          <StatCard
            label="O.S. Abertas"
            value={osAbertasCount}
            className="border-zinc-300 bg-white"
            onPress={() =>
              router.push("/(protected)/(tabs)/ordens-servico?status=ABERTA")
            }
          />
          <StatCard
            label="Aguardando Peça"
            value={indicadores?.osAguardandoPeca ?? 0}
            className="border-zinc-300 bg-white"
            onPress={() =>
              router.push(
                "/(protected)/(tabs)/ordens-servico?status=AGUARDANDO_PECA",
              )
            }
          />
          <StatCard
            label="O.S. Atrasadas"
            value={osAtrasadasCount}
            alerta={osAtrasadasCount > 0}
            corAlerta="laranja"
            className={cn(
              osAtrasadasCount > 0
                ? "border-orange-300 bg-orange-50"
                : "border-zinc-300 bg-white",
            )}
            onPress={() => router.push("/(protected)/(tabs)/ordens-servico")}
          />
        </View>

        <View className="flex-row flex-wrap gap-3.5">
          <View className="min-w-[280px] flex-1">
            <DistribuicaoCard title="Ativos por status" items={ativosPorStatus} />
          </View>
          <View className="min-w-[280px] flex-1">
            <DistribuicaoCard title="O.S. por status" items={osPorStatus} />
          </View>
          <View className="min-w-[280px] flex-1">
            <DistribuicaoCard
              title="O.S. por prioridade"
              items={osPorPrioridade}
            />
          </View>
        </View>

        <View className="flex-col gap-3.5">
          <SecaoExpansivel
            titulo="Paradas abertas"
            quantidade={listaParadasAbertas.length}
            destaqueQuandoComItens
          >
            <View className="gap-2.5">
              {listaParadasAbertas.length === 0 ? (
                <ListaVazia texto="Nenhuma parada aberta." />
              ) : (
                listaParadasAbertas.map((parada) => (
                  <LinhaItem
                    key={parada.id}
                    titulo={parada.motivo ?? "Parada sem motivo informado"}
                    detalhe={`Ativo: ${parada.ativoId}`}
                    badge={formatElapsedTime(parada.inicioEm)}
                    badgeVariant="destructive"
                    onPress={() =>
                      router.push(`/(protected)/paradas/${parada.id}`)
                    }
                  />
                ))
              )}
            </View>
          </SecaoExpansivel>

          <SecaoExpansivel
            titulo="Alertas recentes"
            subtitulo="Alertas em aberto, do mais novo ao mais antigo"
            quantidade={listaAlertasRecentes.length}
            destaqueQuandoComItens
          >
            <View className="gap-2.5">
              {listaAlertasRecentes.length === 0 ? (
                <ListaVazia texto="Nenhum alerta recente." />
              ) : (
                listaAlertasRecentes.map((alerta) => (
                  <LinhaItem
                    key={alerta.id}
                    titulo={alerta.titulo}
                    detalhe={alerta.mensagem}
                    badge={alerta.severidade}
                    onPress={() => {
                      if (alerta.ordemServicoId) {
                        router.push(
                          `/(protected)/ordens-servico/${alerta.ordemServicoId}`,
                        );
                        return;
                      }
                      if (alerta.ativoId) {
                        router.push(`/(protected)/ativos/${alerta.ativoId}`);
                      }
                    }}
                  />
                ))
              )}
            </View>
          </SecaoExpansivel>

          <SecaoExpansivel
            titulo="Ativos parados"
            quantidade={listaAtivosParados.length}
            destaqueQuandoComItens
          >
            <View className="gap-2.5">
              {listaAtivosParados.length === 0 ? (
                <ListaVazia texto="Nenhum ativo parado." />
              ) : (
                listaAtivosParados.map((ativo) => (
                  <LinhaItem
                    key={ativo.id}
                    titulo={`${ativo.codigo} - ${ativo.nome}`}
                    detalhe={`${ativo.tipo} · ${ativo.criticidade}`}
                    badge={ativo.status}
                    onPress={() =>
                      router.push(`/(protected)/ativos/${ativo.id}`)
                    }
                  />
                ))
              )}
            </View>
          </SecaoExpansivel>

          <SecaoExpansivel
            titulo="O.S. críticas"
            quantidade={listaOrdensCriticas.length}
            destaqueQuandoComItens
          >
            <View className="gap-2.5">
              {listaOrdensCriticas.length === 0 ? (
                <ListaVazia texto="Nenhuma O.S. crítica." />
              ) : (
                listaOrdensCriticas.map((ordem) => (
                  <LinhaItem
                    key={ordem.id}
                    titulo={ordem.numero}
                    detalhe={ordem.titulo}
                    badge={ordem.prioridade}
                    badgeVariant="default"
                    onPress={() =>
                      router.push(`/(protected)/ordens-servico/${ordem.id}`)
                    }
                  />
                ))
              )}
            </View>
          </SecaoExpansivel>

          <SecaoExpansivel
            titulo="Materiais críticos"
            quantidade={materiaisCriticos.length}
            destaqueQuandoComItens
          >
            <View className="gap-2.5">
              {materiaisCriticos.length === 0 ? (
                <ListaVazia texto="Nenhum material com estoque baixo." />
              ) : (
                materiaisCriticos.map((material) => (
                  <LinhaItem
                    key={material.id}
                    titulo={`${material.codigo} - ${material.nome}`}
                    detalhe={`Estoque: ${material.estoqueAtual} / Mínimo: ${material.estoqueMinimo}`}
                    badge="Baixo"
                    badgeVariant="destructive"
                    onPress={() => router.push(`/materiais/${material.id}`)}
                  />
                ))
              )}
            </View>
          </SecaoExpansivel>
        </View>
      </ScrollView>
    </View>
  );
}