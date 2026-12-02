import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import type { Ativo } from "@/features/ativos/ativos.types";

import { CriticidadeBadge } from "./criticidade-badge";
import { AtivoStatusBadge } from "./ativo-status-badge";

type AtivoCardProps = {
  ativo: Ativo;
  onPress?: () => void;
};

export function AtivoCard({ ativo, onPress }: AtivoCardProps) {
  return (
    <Pressable
      className="rounded-none border border-zinc-300 bg-white p-5 hover:bg-zinc-50 active:bg-zinc-100"
      onPress={onPress}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-extrabold text-zinc-950">
            {ativo.nome}
          </Text>
          <Text className="text-sm font-bold text-zinc-700">
            Código: {ativo.codigo}
          </Text>
        </View>

        <AtivoStatusBadge status={ativo.status} />
      </View>

      <View className="mt-3.5 flex-row flex-wrap items-center gap-2">
        <CriticidadeBadge criticidade={ativo.criticidade} />
        <Text
          style={{ backgroundColor: "#F4F4F5", borderColor: "#D4D4D8", color: "#27272A" }}
          className="rounded-none border px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider"
        >
          {ativo.tipo}
        </Text>
      </View>

      {ativo.descricao ? (
        <Text className="mt-3 text-sm font-semibold text-zinc-800">
          {ativo.descricao}
        </Text>
      ) : null}
    </Pressable>
  );
}