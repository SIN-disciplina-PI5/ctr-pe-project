import { View } from "react-native";

import { Text } from "@/components/ui/text";

type CriticidadeBadgeProps = {
  criticidade: string;
};

export function CriticidadeBadge({ criticidade }: CriticidadeBadgeProps) {
  const chave = String(criticidade).trim().toUpperCase();
  const isMedia = chave === "MEDIA" || chave === "MÉDIA";
  const isAlta =
    chave === "ALTA" ||
    chave === "CRITICA" ||
    chave === "CRÍTICA";

  const backgroundColor = isMedia
    ? "#FFEDD5"
    : isAlta
      ? "#FEE2E2"
      : "#F4F4F5";

  const borderColor = isMedia
    ? "#FDBA74"
    : isAlta
      ? "#FCA5A5"
      : "#D4D4D8";

  const textColor = isMedia
    ? "#7C2D12"
    : isAlta
      ? "#7F1D1D"
      : "#27272A";

  return (
    <View
      style={{ backgroundColor, borderColor }}
      className="self-start rounded-none border px-2.5 py-1"
    >
      <Text
        style={{ color: textColor }}
        className="rounded-none text-xs font-extrabold uppercase tracking-wider"
      >
        {criticidade}
      </Text>
    </View>
  );
}