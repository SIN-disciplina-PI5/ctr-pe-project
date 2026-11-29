import { Pressable, View } from "react-native";
import { Bot, Sparkles } from "lucide-react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "Quais ordens de serviço foram abertas hoje?",
  "Mostre os ativos com maior tempo de parada este mês.",
  "Qual o custo total de manutenção preventiva no último trimestre?",
  "Liste os materiais com estoque abaixo do mínimo.",
];

export function ChatEmptyState({
  disabled,
  onSelectPrompt,
}: {
  disabled: boolean;
  onSelectPrompt: (prompt: string) => void;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-6 px-4 py-8">
      <View className="items-center gap-3">
        <View className="h-20 w-20 items-center justify-center rounded-full border-2 border-brand/30 bg-brand/10">
          <Icon as={Bot} size={42} className="text-brand" />
        </View>
        <Text className="text-center text-2xl font-black text-zinc-950">
          Como posso ajudar com a manutenção?
        </Text>
        <Text className="max-w-xl text-center text-base font-medium text-zinc-700">
          Pergunte sobre ativos, ordens de serviço, paradas, materiais ou
          custos.
        </Text>
      </View>

      <View className="w-full max-w-3xl flex-row flex-wrap justify-center gap-3">
        {QUICK_PROMPTS.map((prompt) => (
          <Pressable
            key={prompt}
            accessibilityRole="button"
            disabled={disabled}
            onPress={() => onSelectPrompt(prompt)}
            className={cn(
              "w-full flex-row items-center gap-3 rounded-none border border-zinc-300 bg-zinc-100 px-4 py-3.5 md:w-[48%]",
              disabled
                ? "opacity-80"
                : "hover:border-brand hover:bg-zinc-200/80 active:bg-zinc-200",
            )}
          >
            <Icon as={Sparkles} size={18} className="shrink-0 text-brand" />
            <Text className="flex-1 text-sm font-semibold leading-snug text-zinc-700">
              {prompt}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}