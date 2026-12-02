import { Pressable, TextInput, View } from "react-native";
import { Send } from "lucide-react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChatInputBarProps = {
  value: string;
  disabled: boolean;
  canSend: boolean;
  onChangeText: (text: string) => void;
  onSend: () => void;
};

export function ChatInputBar({
  value,
  disabled,
  canSend,
  onChangeText,
  onSend,
}: ChatInputBarProps) {
  return (
    <View className="gap-1.5 rounded-none border border-zinc-300 bg-white p-3.5">
      <View className="flex-row items-end gap-3">
        <TextInput
          value={value}
          onChangeText={onChangeText}
          editable={!disabled}
          multiline
          placeholder="Digite sua pergunta sobre ativos, O.S., paradas ou materiais..."
          placeholderTextColor="#71717A"
          style={{ outlineStyle: "none" } as object}
          onSubmitEditing={() => {
            if (canSend) onSend();
          }}
          className="min-h-[46px] max-h-32 flex-1 rounded-none border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-[15px] font-normal text-zinc-900 outline-none focus:outline-none focus:border-zinc-400"
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar mensagem"
          disabled={!canSend}
          onPress={onSend}
          className={cn(
            "h-[46px] flex-row items-center justify-center gap-2 rounded-none border px-5",
            canSend
              ? "border-brand bg-brand hover:opacity-95 active:opacity-90"
              : "border-zinc-300 bg-zinc-200",
          )}
        >
          <Icon
            as={Send}
            size={18}
            className={canSend ? "text-white" : "text-zinc-500"}
          />
          <Text
            className={cn(
              "text-sm font-extrabold uppercase tracking-wider",
              canSend ? "text-white" : "text-zinc-500",
            )}
          >
            Enviar
          </Text>
        </Pressable>
      </View>

      <Text className="text-xs font-medium text-zinc-600">
        Pressione Enter para enviar · Shift + Enter para quebrar linha
      </Text>
    </View>
  );
}