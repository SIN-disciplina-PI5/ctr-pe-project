import { router } from "expo-router";
import { SearchX } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";

import { PermissionGate } from "@/components/domain/permission-gate";
import { EmptyState } from "@/components/feedback/empty-state";
import { PrioridadeBadge } from "@/components/domain/prioridade-badge";
import { StatusBadge } from "@/components/domain/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { TIPO_OS_LABEL } from "@/constants/status";
import { useOrdensServico } from "@/features/ordens-servico/ordens-servico.hooks";
import { useSelectedEmpresaId } from "@/hooks/use-selected-empresa";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { OrdemServico } from "@/types/ordem-servico";

function OrdemServicoCard({ ordem }: { ordem: OrdemServico }) {
  const isCritica = ordem.prioridade === "CRITICA";

  return (
    <Pressable
      onPress={() => router.push(`/ordens-servico/${ordem.id}`)}
      className={cn(
        "gap-3.5 rounded-none border p-5 hover:bg-zinc-50 active:bg-zinc-100",
        isCritica ? "border-orange-300 bg-orange-50/40" : "border-zinc-300 bg-white",
      )}
    >
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-1">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-700">
            {ordem.numero}
          </Text>
          <Text className="text-lg font-extrabold text-zinc-950">
            {ordem.titulo}
          </Text>
          <Text className="text-sm font-bold text-zinc-800">
            {ordem.ativo
              ? `${ordem.ativo.codigo} · ${ordem.ativo.nome}`
              : "Ativo não informado"}
          </Text>
        </View>

        <StatusBadge status={ordem.status} />
      </View>

      <View className="flex-row flex-wrap items-center gap-2.5 border-t border-zinc-200 pt-3">
        <PrioridadeBadge prioridade={ordem.prioridade} />
        <Text className="text-sm font-bold text-zinc-800">
          {TIPO_OS_LABEL[ordem.tipo]}
        </Text>
      </View>

      <View className="gap-1">
        <Text className="text-sm font-semibold text-zinc-800">
          Responsável:{" "}
          <Text className="font-bold text-zinc-950">
            {ordem.responsavel?.nome ?? "Não definido"}
          </Text>
        </Text>
        <Text className="text-sm font-semibold text-zinc-800">
          Prazo:{" "}
          <Text className="font-bold text-zinc-950">
            {formatDateTime(ordem.prazoEm) ?? "Não definido"}
          </Text>
        </Text>
      </View>
    </Pressable>
  );
}

export default function OrdensServicoScreen() {
  const empresaId = useSelectedEmpresaId();
  const [search, setSearch] = useState("");

  const filters = useMemo(
    () => ({
      empresaId: empresaId ?? undefined,
      search: search || undefined,
    }),
    [empresaId, search],
  );

  const {
    data: ordens,
    isLoading,
    isError,
    refetch,
  } = useOrdensServico(filters);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <ActivityIndicator color="#18181B" />
        <Text className="mt-3 text-base font-bold text-zinc-900">
          Carregando ordens de serviço...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="text-xl font-black text-zinc-950">
          Erro ao carregar ordens de serviço
        </Text>
        <Text className="mt-2 text-center text-sm font-semibold text-zinc-700">
          Não foi possível buscar as ordens cadastradas.
        </Text>
        <Button
          className="mt-4 rounded-none border border-brand bg-brand px-5 py-2.5"
          onPress={() => refetch()}
        >
          <Text className="text-sm font-extrabold text-white">
            Tentar novamente
          </Text>
        </Button>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="flex-1 justify-center">
          <Text className="text-2xl font-black uppercase tracking-wide text-zinc-950">
            Ordens de Serviço
          </Text>
          <Text className="mt-1 text-sm font-semibold text-zinc-700">
            Acompanhe as ordens abertas, em execução e encerradas.
          </Text>
        </View>

        <PermissionGate permission="workOrdersCreate">
          <Button
            className="rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90"
            onPress={() => router.push("/ordens-servico/nova")}
          >
            <Text className="text-sm font-extrabold uppercase tracking-wider text-white">
              Nova
            </Text>
          </Button>
        </PermissionGate>
      </View>

      <View className="flex-1 px-5 py-5 md:px-6">
        <View className="mb-4">
          <Input
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por número, título ou ativo..."
            className="h-12 rounded-none border-zinc-300 bg-white px-4 text-base font-medium text-zinc-950"
          />
        </View>

        <FlatList
          data={ordens ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3.5 pb-8"
          renderItem={({ item }) => <OrdemServicoCard ordem={item} />}
          ListEmptyComponent={
            search ? (
              <EmptyState
                icon={SearchX}
                title="Nenhuma ordem de serviço encontrada"
                description={`Nada corresponde a "${search}".`}
                actionLabel="Limpar busca"
                onAction={() => setSearch("")}
              />
            ) : (
              <EmptyState
                title="Nenhuma ordem de serviço"
                description="Crie a primeira ordem para começar."
              />
            )
          }
        />
      </View>
    </View>
  );
}