import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { PermissionGate } from "@/components/domain/permission-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import {
  useIgnorarAlerta,
  useMarcarAlertaLido,
  useResolverAlerta,
} from "@/features/alertas/alertas.hooks";
import { formatDateTime } from "@/lib/dates";
import type { Alerta, Severidade, StatusAlerta, TipoAlerta } from "@/types/alerta";

const SEVERIDADE_LABEL: Record<Severidade, string> = {
  BAIXA: "Baixa",
  MEDIA: "Média",
  ALTA: "Alta",
  CRITICA: "Crítica",
};

const STATUS_LABEL: Record<StatusAlerta, string> = {
  ABERTO: "Aberto",
  LIDO: "Lido",
  RESOLVIDO: "Resolvido",
  IGNORADO: "Ignorado",
};

const TIPO_LABEL: Record<TipoAlerta, string> = {
  ATIVO_PARADO: "Ativo parado",
  OS_ATRASADA: "O.S. atrasada",
  AGUARDANDO_PECA: "Aguardando peça",
  ESTOQUE_BAIXO: "Estoque baixo",
  CUSTO_ALTO: "Custo alto",
  OUTRO: "Outro",
};

type EstiloTag = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILO_NEUTRO: EstiloTag = {
  backgroundColor: "#F4F4F5",
  borderColor: "#D4D4D8",
  textColor: "#27272A",
};

const ESTILO_INFO: EstiloTag = {
  backgroundColor: "#DBEAFE",
  borderColor: "#93C5FD",
  textColor: "#1E3A8A",
};

const ESTILO_LARANJA: EstiloTag = {
  backgroundColor: "#FFEDD5",
  borderColor: "#FDBA74",
  textColor: "#7C2D12",
};

const ESTILO_VERDE: EstiloTag = {
  backgroundColor: "#DCFCE7",
  borderColor: "#86EFAC",
  textColor: "#14532D",
};

const ESTILO_CRITICO: EstiloTag = {
  backgroundColor: "#FEE2E2",
  borderColor: "#FCA5A5",
  textColor: "#7F1D1D",
};

const ESTILOS_SEVERIDADE: Record<Severidade, EstiloTag> = {
  BAIXA: ESTILO_NEUTRO,
  MEDIA: ESTILO_INFO,
  ALTA: ESTILO_LARANJA,
  CRITICA: ESTILO_CRITICO,
};

const ESTILOS_STATUS: Record<StatusAlerta, EstiloTag> = {
  ABERTO: ESTILO_LARANJA,
  LIDO: ESTILO_INFO,
  RESOLVIDO: ESTILO_VERDE,
  IGNORADO: ESTILO_NEUTRO,
};

type Props = {
  alerta: Alerta;
};

export function AlertaCard({ alerta }: Props) {
  const marcarLido = useMarcarAlertaLido();
  const resolver = useResolverAlerta();
  const ignorar = useIgnorarAlerta();

  function abrirRelacionada() {
    if (alerta.ordemServicoId) {
      router.push(`/(protected)/ordens-servico/${alerta.ordemServicoId}`);
      return;
    }

    if (alerta.ativoId) {
      router.push(`/(protected)/ativos/${alerta.ativoId}`);
    }
  }

  const temDestino = Boolean(alerta.ordemServicoId || alerta.ativoId);
  const estiloSeveridade =
    ESTILOS_SEVERIDADE[alerta.severidade] ?? ESTILO_NEUTRO;
  const estiloStatus = ESTILOS_STATUS[alerta.status] ?? ESTILO_NEUTRO;

  return (
    <Card className="rounded-none border-zinc-300 bg-white">
      <CardContent className="gap-3.5 p-5">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-lg font-extrabold text-zinc-950">
              {alerta.titulo}
            </Text>
            <Text className="text-sm font-semibold text-zinc-800">
              {alerta.mensagem}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: estiloSeveridade.backgroundColor,
              borderColor: estiloSeveridade.borderColor,
            }}
            className="self-start rounded-none border px-2.5 py-1"
          >
            <Text
              style={{ color: estiloSeveridade.textColor }}
              className="rounded-none text-xs font-extrabold uppercase tracking-wider"
            >
              {SEVERIDADE_LABEL[alerta.severidade]}
            </Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-2">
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
              {STATUS_LABEL[alerta.status]}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: ESTILO_NEUTRO.backgroundColor,
              borderColor: ESTILO_NEUTRO.borderColor,
            }}
            className="self-start rounded-none border px-2.5 py-1"
          >
            <Text
              style={{ color: ESTILO_NEUTRO.textColor }}
              className="rounded-none text-xs font-extrabold uppercase tracking-wider"
            >
              {TIPO_LABEL[alerta.tipo]}
            </Text>
          </View>
        </View>

        <Text className="text-xs font-bold text-zinc-700">
          Gerado em: {formatDateTime(alerta.geradoEm)}
        </Text>

        <View className="flex-row flex-wrap gap-2.5 pt-1">
          {temDestino ? (
            <Pressable
              onPress={abrirRelacionada}
              className="rounded-none border border-zinc-300 bg-white px-4 py-2 hover:bg-zinc-100 active:bg-zinc-200"
            >
              <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                Abrir
              </Text>
            </Pressable>
          ) : null}

          <PermissionGate permission="alertsManage">
            {alerta.status === "ABERTO" ? (
              <Pressable
                onPress={() => marcarLido.mutate(alerta.id)}
                disabled={marcarLido.isPending}
                className="rounded-none border border-zinc-300 bg-zinc-100 px-4 py-2 hover:bg-zinc-200 active:bg-zinc-300 disabled:opacity-50"
              >
                <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
                  Lido
                </Text>
              </Pressable>
            ) : null}

            {alerta.status !== "RESOLVIDO" && alerta.status !== "IGNORADO" ? (
              <>
                <Pressable
                  onPress={() => resolver.mutate(alerta.id)}
                  disabled={resolver.isPending}
                  style={{ backgroundColor: "#EA580C", borderColor: "#EA580C" }}
                  className="rounded-none border px-4 py-2 hover:opacity-90 active:opacity-80 disabled:opacity-50"
                >
                  <Text
                    style={{ color: "#FFFFFF" }}
                    className="text-xs font-extrabold uppercase tracking-wider"
                  >
                    Resolver
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => ignorar.mutate(alerta.id)}
                  disabled={ignorar.isPending}
                  style={{ backgroundColor: "#B91C1C", borderColor: "#B91C1C" }}
                  className="rounded-none border px-4 py-2 hover:opacity-90 active:opacity-80 disabled:opacity-50"
                >
                  <Text
                    style={{ color: "#FFFFFF" }}
                    className="text-xs font-extrabold uppercase tracking-wider"
                  >
                    Ignorar
                  </Text>
                </Pressable>
              </>
            ) : null}
          </PermissionGate>
        </View>
      </CardContent>
    </Card>
  );
}