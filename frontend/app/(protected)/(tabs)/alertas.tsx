import { router } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";

import { AlertaCard } from "@/components/domain/alerta-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { Text } from "@/components/ui/text";
import { useAlertas } from "@/features/alertas/alertas.hooks";
import { useSelectedEmpresaId } from "@/hooks/use-selected-empresa";

export default function AlertasScreen() {
  const empresaId = useSelectedEmpresaId();

  const filters = useMemo(
    () => ({
      empresaId: empresaId ?? undefined,
    }),
    [empresaId],
  );

  const { data: alertas, isLoading, isError, refetch } = useAlertas(filters);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <ActivityIndicator />
        <Text className="mt-3 text-base font-bold text-zinc-900">
          Carregando alertas...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="text-xl font-extrabold text-zinc-950">
          Erro ao carregar alertas
        </Text>
        <Text className="mt-2 text-center text-sm font-semibold text-zinc-700">
          Não foi possível buscar os alertas.
        </Text>
        <Pressable
          onPress={() => refetch()}
          className="mt-4 rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
        >
          <Text className="text-sm font-extrabold uppercase tracking-wider text-white">
            Tentar novamente
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="flex-1 justify-center">
          <Text className="text-2xl font-black uppercase tracking-wide text-zinc-950">
            Alertas
          </Text>
          <Text className="mt-1 text-sm font-semibold text-zinc-700">
            Alertas operacionais e preventivos do sistema.
          </Text>
        </View>

        <Pressable
          onPress={() => router.push("/(protected)/alertas/me")}
          className="rounded-none border border-zinc-300 bg-white px-5 py-2.5 hover:bg-zinc-100 active:bg-zinc-200"
        >
          <Text className="text-sm font-extrabold uppercase tracking-wider text-zinc-950">
            Meus alertas
          </Text>
        </Pressable>
      </View>

      <View className="flex-1 px-5 py-5 md:px-6">
        <FlatList
          data={alertas ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3.5 pb-8"
          renderItem={({ item }) => <AlertaCard alerta={item} />}
          ListEmptyComponent={
            <EmptyState
              title="Nenhum alerta encontrado"
              description="Quando houver ocorrências, elas aparecerão aqui."
            />
          }
        />
      </View>
    </View>
  );
}