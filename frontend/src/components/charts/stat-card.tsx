import { Pressable, View } from "react-native";
import { type LucideIcon } from "lucide-react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  alerta?: boolean;
  corAlerta?: "vermelho" | "laranja";
  onPress?: () => void;
  className?: string;
};

export function StatCard({
  label,
  value,
  hint,
  alerta = false,
  corAlerta = "vermelho",
  onPress,
  className,
}: StatCardProps) {
  const isVermelho = alerta && corAlerta === "vermelho";
  const isLaranja = alerta && corAlerta === "laranja";

  const fundoCard = isVermelho
    ? "border-red-300 bg-red-50"
    : isLaranja
      ? "border-orange-300 bg-orange-50"
      : "border-zinc-300 bg-white";

  const corValor = isVermelho
    ? "text-red-700"
    : isLaranja
      ? "text-[#d65a15]"
      : "text-zinc-950";

  const conteudo = (
    <View
      className={cn(
        "min-h-[108px] items-center justify-center rounded-none border px-4 py-4",
        fundoCard,
        className,
      )}
    >
      <Text className={cn("text-3xl font-black tracking-tight", corValor)}>
        {value}
      </Text>

      <View className="my-2.5 h-px w-full bg-zinc-200" />

      <Text
        numberOfLines={1}
        className="text-center text-sm font-extrabold uppercase tracking-wide text-zinc-900"
      >
        {label}
      </Text>

      {hint ? (
        <Text className="mt-1 text-xs font-medium text-zinc-600">{hint}</Text>
      ) : null}
    </View>
  );

  if (!onPress) {
    return <View className="min-w-[165px] flex-1">{conteudo}</View>;
  }

  return (
    <Pressable className="min-w-[165px] flex-1" onPress={onPress}>
      {conteudo}
    </Pressable>
  );
}