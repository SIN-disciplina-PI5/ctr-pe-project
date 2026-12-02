import { View, FlatList, Pressable } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { useParadas } from "@/features/paradas/paradas.hooks";
import { useEmpresaStore } from "@/store/empresa-store";
import { RoleGate } from "@/components/domain/role-gate";
import { ModalEncerrarParada } from "@/features/paradas/modal-encerrar-parada";
import { ModalCancelarParada } from "@/features/paradas/modal-cancelar-parada";
import { ParadasFiltros } from "@/features/paradas/paradas-filtros";
import type { StatusParada } from "@/features/paradas/paradas.types";
import { EmptyState } from "@/components/feedback/empty-state";
import { Text } from "@/components/ui/text";

const STATUS_LABELS: Record<StatusParada, string> = {
  ABERTA: "Aberta",
  ENCERRADA: "Encerrada",
  CANCELADA: "Cancelada",
};

type EstiloStatus = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILOS_STATUS: Record<StatusParada, EstiloStatus> = {
  ABERTA: {
    backgroundColor: "#FFEDD5",
    borderColor: "#FDBA74",
    textColor: "#7C2D12",
  },
  ENCERRADA: {
    backgroundColor: "#F4F4F5",
    borderColor: "#D4D4D8",
    textColor: "#27272A",
  },
  CANCELADA: {
    backgroundColor: "#F4F4F5",
    borderColor: "#D4D4D8",
    textColor: "#27272A",
  },
};

export default function ParadasScreen() {
  const router = useRouter();
  const { empresaId } = useEmpresaStore();
  const [statusFiltro, setStatusFiltro] = useState<StatusParada | undefined>(undefined);
  const [encerrarId, setEncerrarId] = useState<string | null>(null);
  const [cancelarId, setCancelarId] = useState<string | null>(null);

  const { data: paradas, isLoading, isError } = useParadas({
    empresaId: empresaId ?? undefined,
    status: statusFiltro,
  });

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="flex-1 justify-center">
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Paradas
          </Text>
          <Text className="mt-1 text-sm font-semibold text-zinc-700">
            Registro e acompanhamento de paradas de ativos.
          </Text>
        </View>

        <RoleGate perfis={["ADMIN", "SUPERVISOR"]}>
          <Pressable
            onPress={() => router.push("/(protected)/paradas/nova")}
            className="rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
          >
            <Text className="text-sm font-extrabold uppercase tracking-wider text-white">
              Nova parada
            </Text>
          </Pressable>
        </RoleGate>
      </View>

      <View className="flex-1 px-5 py-5 md:px-6">
        <View className="mb-4">
          <ParadasFiltros status={statusFiltro} onStatusChange={setStatusFiltro} />
        </View>

        {isLoading && (
          <Text className="py-4 text-center text-base font-bold text-zinc-900">
            Carregando...
          </Text>
        )}
        {isError && (
          <Text className="py-4 text-center text-base font-extrabold text-zinc-950">
            Erro ao carregar paradas.
          </Text>
        )}

        <FlatList
          data={paradas}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3.5 pb-8"
          renderItem={({ item }) => {
            const estilo = ESTILOS_STATUS[item.status] ?? ESTILOS_STATUS.CANCELADA;

            return (
              <View className="rounded-none border border-zinc-300 bg-white p-5">
                <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
                  <View
                    style={{
                      backgroundColor: estilo.backgroundColor,
                      borderColor: estilo.borderColor,
                    }}
                    className="self-start rounded-none border px-2.5 py-1"
                  >
                    <Text
                      style={{ color: estilo.textColor }}
                      className="rounded-none text-xs font-extrabold uppercase tracking-wider"
                    >
                      {STATUS_LABELS[item.status]}
                    </Text>
                  </View>

                  {item.programada && (
                    <View
                      style={{
                        backgroundColor: "#F4F4F5",
                        borderColor: "#D4D4D8",
                      }}
                      className="self-start rounded-none border px-2.5 py-1"
                    >
                      <Text
                        style={{ color: "#27272A" }}
                        className="rounded-none text-xs font-extrabold uppercase tracking-wider"
                      >
                        Programada
                      </Text>
                    </View>
                  )}
                </View>

                <Text className="mb-1 text-base font-bold text-zinc-950">
                  Início: {formatDate(item.inicioEm)}
                </Text>
                {item.fimEm && (
                  <Text className="mb-1 text-base font-bold text-zinc-950">
                    Fim: {formatDate(item.fimEm)}
                  </Text>
                )}
                {item.duracaoMinutos != null && (
                  <Text className="mb-1 text-sm font-bold text-zinc-800">
                    Duração: {item.duracaoMinutos} min
                  </Text>
                )}
                {item.motivo && (
                  <Text className="mb-1 text-sm font-semibold text-zinc-800">
                    Motivo: {item.motivo}
                  </Text>
                )}

                <View className="mt-3.5 flex-row flex-wrap items-center gap-4">
                  <Pressable onPress={() => router.push(`/(protected)/paradas/${item.id}`)}>
                    <Text className="text-sm font-extrabold uppercase tracking-wider text-brand hover:underline">
                      Detalhes
                    </Text>
                  </Pressable>
                  <RoleGate perfis={["ADMIN", "SUPERVISOR"]}>
                    {item.status === "ABERTA" && (
                      <>
                        <Pressable onPress={() => setEncerrarId(item.id)}>
                          <Text className="text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:underline">
                            Encerrar
                          </Text>
                        </Pressable>
                        <Pressable onPress={() => setCancelarId(item.id)}>
                          <Text className="text-sm font-extrabold uppercase tracking-wider text-zinc-700 hover:text-zinc-950 hover:underline">
                            Cancelar
                          </Text>
                        </Pressable>
                      </>
                    )}
                  </RoleGate>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            !isLoading ? (
              <EmptyState
                title="Nenhuma parada encontrada"
                description="As paradas de ativos registradas aparecerão aqui."
              />
            ) : null
          }
        />

        <ModalEncerrarParada paradaId={encerrarId} onClose={() => setEncerrarId(null)} />
        <ModalCancelarParada paradaId={cancelarId} onClose={() => setCancelarId(null)} />
      </View>
    </View>
  );
}