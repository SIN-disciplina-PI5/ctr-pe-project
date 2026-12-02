import { router } from "expo-router";
import { ActivityIndicator, FlatList, View } from "react-native";

import { AtivoCard } from "@/components/domain/ativo-card";
import { PermissionGate } from "@/components/domain/permission-gate";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { useAtivos } from "@/features/ativos/ativos.hooks";
import { SearchX } from "lucide-react-native";
import { useState } from "react";

export default function AtivosScreen() {
  const [search, setSearch] = useState("");
  const { data: ativos, isLoading, isError, refetch } = useAtivos({
    search: search || undefined,
  });

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <ActivityIndicator color="#18181B" />
        <Text className="mt-3 text-base font-bold text-zinc-900">
          Carregando ativos...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="text-xl font-black text-zinc-950">
          Erro ao carregar ativos
        </Text>
        <Text className="mt-2 text-center text-sm font-semibold text-zinc-700">
          Não foi possível buscar os ativos cadastrados.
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
            Ativos
          </Text>
          <Text className="mt-1 text-sm font-semibold text-zinc-700">
            Máquinas, caminhões e equipamentos cadastrados.
          </Text>
        </View>

        <View className="flex-row flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            className="rounded-none border-zinc-300 bg-white px-4 py-2.5 hover:border-brand hover:bg-zinc-50"
            onPress={() => router.push("/ativos/qr-scan")}
          >
            <Text className="text-sm font-extrabold uppercase tracking-wider text-zinc-900">
              Ler QR
            </Text>
          </Button>
          <PermissionGate permission="assetsManage">
            <Button
              className="rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90"
              onPress={() => router.push("/ativos/novo")}
            >
              <Text className="text-sm font-extrabold uppercase tracking-wider text-white">
                Novo
              </Text>
            </Button>
          </PermissionGate>
        </View>
      </View>

      <View className="flex-1 px-5 py-5 md:px-6">
        <View className="mb-4">
          <Input
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por nome ou código..."
            className="h-12 rounded-none border-zinc-300 bg-white px-4 text-base font-medium text-zinc-950"
          />
        </View>

        <FlatList
          data={ativos ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3.5 pb-8"
          renderItem={({ item }) => (
            <AtivoCard
              ativo={item}
              onPress={() => router.push(`/ativos/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            search ? (
              <EmptyState
                icon={SearchX}
                title="Nenhum ativo encontrado"
                description={`Nada corresponde a "${search}".`}
                actionLabel="Limpar busca"
                onAction={() => setSearch("")}
              />
            ) : (
              <EmptyState
                title="Nenhum ativo cadastrado"
                description="Cadastre o primeiro ativo para começar."
              />
            )
          }
        />
      </View>
    </View>
  );
}