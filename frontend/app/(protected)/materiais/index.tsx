import { router } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";
import { SearchX, X } from "lucide-react-native";
import { useMemo, useState } from "react";

import { PermissionGate } from "@/components/domain/permission-gate";
import { EmptyState } from "@/components/feedback/empty-state";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { useMateriais } from "@/features/materiais/materiais.hooks";
import type { Material } from "@/features/materiais/materiais.types";

type EstiloStatusMaterial = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILO_ATIVO: EstiloStatusMaterial = {
  backgroundColor: "#DCFCE7",
  borderColor: "#86EFAC",
  textColor: "#14532D",
};

const ESTILO_INATIVO: EstiloStatusMaterial = {
  backgroundColor: "#E4E4E7",
  borderColor: "#A1A1AA",
  textColor: "#18181B",
};

function MaterialCard({ material }: { material: Material }) {
  const estiloStatus = material.ativo ? ESTILO_ATIVO : ESTILO_INATIVO;

  return (
    <Pressable
      className="rounded-none border border-zinc-300 bg-white p-5 hover:bg-zinc-50 active:bg-zinc-100"
      onPress={() => router.push(`/materiais/${material.id}`)}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-extrabold text-zinc-950">
            {material.nome}
          </Text>
          <Text className="text-sm font-bold text-zinc-700">
            Código: {material.codigo}
          </Text>
        </View>

        <View
          style={{
            backgroundColor: estiloStatus.backgroundColor,
            borderColor: estiloStatus.borderColor,
          }}
          className="self-start rounded-none border px-2.5 py-1"
        >
          <Text
            style={{ color: estiloStatus.textColor }}
            className="rounded-none text-xs font-extrabold uppercase tracking-wider"
          >
            {material.ativo ? "ATIVO" : "INATIVO"}
          </Text>
        </View>
      </View>

      <View className="mt-3.5 gap-1">
        <Text className="text-sm font-bold text-zinc-900">
          Estoque: {material.estoqueAtual} {material.unidade}
        </Text>
        <Text className="text-sm font-bold text-zinc-800">
          Mínimo: {material.estoqueMinimo} {material.unidade}
        </Text>
        <Text className="text-sm font-semibold text-zinc-800">
          Custo médio: R$ {material.custoMedio}
        </Text>
      </View>
    </Pressable>
  );
}

export default function MateriaisScreen() {
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim().toLowerCase();

  const {
    data: materiais,
    isLoading,
    isError,
    refetch,
  } = useMateriais({
    search: search.trim() || undefined,
  });

  const materiaisFiltrados = useMemo(() => {
    const lista = materiais ?? [];
    if (!trimmedSearch) return lista;

    return lista.filter((item) => {
      const nome = (item.nome ?? "").toLowerCase();
      const codigo = (item.codigo ?? "").toLowerCase();
      return nome.includes(trimmedSearch) || codigo.includes(trimmedSearch);
    });
  }, [materiais, trimmedSearch]);

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="text-xl font-extrabold text-zinc-950">
          Erro ao carregar materiais
        </Text>
        <Text className="mt-2 text-center text-sm font-semibold text-zinc-700">
          Não foi possível buscar os materiais cadastrados.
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
            Materiais
          </Text>
          <Text className="mt-1 text-sm font-semibold text-zinc-700">
            Peças e materiais usados nas ordens de serviço.
          </Text>
        </View>

        <PermissionGate permission="materialsManage">
          <Pressable
            onPress={() => router.push("/materiais/novo")}
            className="rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
          >
            <Text className="text-sm font-extrabold uppercase tracking-wider text-white">
              Novo
            </Text>
          </Pressable>
        </PermissionGate>
      </View>

      <View className="flex-1 px-5 py-5 md:px-6">
        <View className="mb-4 flex-row items-center gap-2">
          <View className="flex-1">
            <Input
              value={search}
              onChangeText={(text) => setSearch(text)}
              placeholder="Buscar por nome ou código..."
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
              className="rounded-none border-zinc-300 bg-white text-sm font-semibold text-zinc-950"
            />
          </View>

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch("")}
              accessibilityLabel="Limpar busca"
              className="h-10 flex-row items-center justify-center gap-1.5 rounded-none border border-zinc-300 bg-white px-3.5 hover:bg-zinc-100 active:bg-zinc-200"
            >
              <X size={16} color="#18181B" />
              <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                Limpar
              </Text>
            </Pressable>
          )}
        </View>

        {isLoading ? (
          <View className="flex-1 items-center justify-center py-10">
            <ActivityIndicator />
            <Text className="mt-3 text-base font-bold text-zinc-900">
              Carregando materiais...
            </Text>
          </View>
        ) : (
          <FlatList
            data={materiaisFiltrados}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3.5 pb-8"
            renderItem={({ item }) => <MaterialCard material={item} />}
            ListEmptyComponent={
              trimmedSearch ? (
                <EmptyState
                  icon={SearchX}
                  title="Nenhum material encontrado"
                  description={`Nada corresponde a "${search.trim()}".`}
                  actionLabel="Limpar busca"
                  onAction={() => setSearch("")}
                />
              ) : (
                <EmptyState
                  title="Nenhum material cadastrado"
                  description="Cadastre o primeiro material para começar."
                />
              )
            }
          />
        )}
      </View>
    </View>
  );
}