import { View, Text, Pressable } from "react-native";
import type { StatusParada } from "./paradas.types";

const STATUS_OPTIONS: { label: string; value: StatusParada | undefined }[] = [
  { label: "Todas", value: undefined },
  { label: "Aberta", value: "ABERTA" },
  { label: "Encerrada", value: "ENCERRADA" },
  { label: "Cancelada", value: "CANCELADA" },
];

type ParadasFiltrosProps = {
  status: StatusParada | undefined;
  onStatusChange: (status: StatusParada | undefined) => void;
};

export function ParadasFiltros({ status, onStatusChange }: ParadasFiltrosProps) {
  return (
    <View className="mb-4 flex-row flex-wrap gap-2.5">
      {STATUS_OPTIONS.map((op) => {
        const selecionado = status === op.value;

        return (
          <Pressable
            key={String(op.value)}
            onPress={() => onStatusChange(op.value)}
            style={
              selecionado
                ? { backgroundColor: "#EA580C", borderColor: "#EA580C" }
                : { backgroundColor: "#FFFFFF", borderColor: "#D4D4D8" }
            }
            className="rounded-none border px-3.5 py-2"
          >
            <Text
              style={{ color: selecionado ? "#FFFFFF" : "#18181B" }}
              className="rounded-none text-xs font-extrabold uppercase tracking-wider"
            >
              {op.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}