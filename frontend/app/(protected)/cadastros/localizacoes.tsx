import { useState } from "react";
import { View, Text, FlatList, Pressable, TextInput, Alert } from "react-native";
import { useRouter } from "expo-router";
import { PermissionGate } from "@/components/domain/permission-gate";
import {
  useLocalizacoes,
  useDeleteLocalizacao,
} from "@/features/localizacoes/localizacoes.hooks";
import { useSelectedEmpresaId } from "@/hooks/use-selected-empresa";
import { EmptyState } from "@/components/feedback/empty-state";

type EstiloStatusLocalizacao = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILO_ATIVA: EstiloStatusLocalizacao = {
  backgroundColor: "#DCFCE7",
  borderColor: "#86EFAC",
  textColor: "#14532D",
};

const ESTILO_INATIVA: EstiloStatusLocalizacao = {
  backgroundColor: "#F4F4F5",
  borderColor: "#D4D4D8",
  textColor: "#27272A",
};

export default function LocalizacoesScreen() {
  const router = useRouter();
  const empresaId = useSelectedEmpresaId();
  const [search, setSearch] = useState("");
  const [ativa, setAtiva] = useState<boolean | undefined>(undefined);

  const {
    data: localizacoes,
    isLoading,
    isError,
    refetch,
  } = useLocalizacoes({
    empresaId: empresaId ?? undefined,
    search: search.trim() || undefined,
    ativa,
  });
  const { mutate: deleteLocalizacao } = useDeleteLocalizacao();

  function handleInativar(id: string) {
    Alert.alert("Inativar localização", "Confirmar inativação?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Inativar",
        style: "destructive",
        onPress: () => deleteLocalizacao(id),
      },
    ]);
  }

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="flex-1 justify-center">
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Localizações
          </Text>
          <Text className="mt-1 text-sm font-normal text-zinc-700">
            Áreas, setores e unidades físicas cadastradas.
          </Text>
        </View>

        <PermissionGate permission="locationsManage">
          <Pressable
            onPress={() => router.push("/(protected)/cadastros/localizacao-nova")}
            className="rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
          >
            <Text className="text-sm font-bold uppercase tracking-wider text-white">
              Nova localização
            </Text>
          </Pressable>
        </PermissionGate>
      </View>

      <View className="flex-1 px-5 py-5 md:px-6">
        <TextInput
          placeholder="Buscar por nome ou código..."
          placeholderTextColor="#71717A"
          value={search}
          onChangeText={setSearch}
          className="mb-3.5 rounded-none border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-normal text-zinc-950"
        />

        <View className="mb-4 flex-row flex-wrap gap-2.5">
          {[
            { label: "Todas", value: undefined },
            { label: "Ativas", value: true },
            { label: "Inativas", value: false },
          ].map((op) => {
            const selecionado = ativa === op.value;

            return (
              <Pressable
                key={String(op.value)}
                onPress={() => setAtiva(op.value)}
                style={
                  selecionado
                    ? { backgroundColor: "#EA580C", borderColor: "#EA580C" }
                    : { backgroundColor: "#FFFFFF", borderColor: "#D4D4D8" }
                }
                className="rounded-none border px-3.5 py-2"
              >
                <Text
                  style={{ color: selecionado ? "#FFFFFF" : "#18181B" }}
                  className="rounded-none text-xs font-bold uppercase tracking-wider"
                >
                  {op.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading && (
          <Text className="py-4 text-center text-base font-medium text-zinc-900">
            Carregando...
          </Text>
        )}

        {isError && (
          <View className="items-center py-6">
            <Text className="text-center text-base font-semibold text-zinc-950">
              Erro ao carregar localizações.
            </Text>
            <Pressable
              onPress={() => refetch()}
              className="mt-3 rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
            >
              <Text className="text-sm font-bold uppercase tracking-wider text-white">
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        )}

        <FlatList
          data={localizacoes ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3.5 pb-8"
          renderItem={({ item }) => {
            const estiloStatus = item.ativa ? ESTILO_ATIVA : ESTILO_INATIVA;

            return (
              <View className="rounded-none border border-zinc-300 bg-white p-5">
                <View className="mb-1 flex-row flex-wrap items-center justify-between gap-2">
                  <Text className="text-lg font-bold text-zinc-950">
                    {item.nome}
                  </Text>
                  <View
                    style={{
                      backgroundColor: estiloStatus.backgroundColor,
                      borderColor: estiloStatus.borderColor,
                    }}
                    className="self-start rounded-none border px-2.5 py-1"
                  >
                    <Text
                      style={{ color: estiloStatus.textColor }}
                      className="rounded-none text-xs font-bold uppercase tracking-wider"
                    >
                      {item.ativa ? "Ativa" : "Inativa"}
                    </Text>
                  </View>
                </View>

                {item.codigo ? (
                  <Text className="mb-2 text-sm font-semibold text-zinc-600">
                    Código: {item.codigo}
                  </Text>
                ) : null}

                <PermissionGate permission="locationsManage">
                  <View className="mt-2.5 flex-row flex-wrap items-center gap-4">
                    <Pressable
                      onPress={() =>
                        router.push(
                          `/(protected)/cadastros/localizacao-editar?id=${item.id}`,
                        )
                      }
                    >
                      <Text className="text-sm font-semibold uppercase tracking-wider text-brand hover:underline">
                        Editar
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => handleInativar(item.id)}>
                      <Text className="text-sm font-semibold uppercase tracking-wider text-zinc-700 hover:text-zinc-950 hover:underline">
                        Inativar
                      </Text>
                    </Pressable>
                  </View>
                </PermissionGate>
              </View>
            );
          }}
          ListEmptyComponent={
            !isLoading && !isError ? (
              <EmptyState
                title="Nenhuma localização encontrada"
                description="Cadastre uma localização para começar."
              />
            ) : null
          }
        />
      </View>
    </View>
  );
}