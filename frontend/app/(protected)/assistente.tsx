import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { FileText, Plus } from "lucide-react-native";

import { Card, CardContent } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useSendChatMessage } from "@/features/assistente/assistente.hooks";
import type { ChatViewMessage } from "@/features/assistente/assistente.types";
import {
  extractGeneratedReport,
  extractQueryBlocks,
} from "@/features/assistente/assistente.utils";
import { ChatEmptyState } from "@/features/assistente/components/chat-empty-state";
import { ChatInputBar } from "@/features/assistente/components/chat-input-bar";
import {
  AssistantMessage,
  ChatTypingIndicator,
  UserMessage,
} from "@/features/assistente/components/chat-messages";
import { useSelectedEmpresaId } from "@/hooks/use-selected-empresa";
import { cn } from "@/lib/utils";

function errorMessageOf(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response
  ) {
    const data = error.response.data;
    if (
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
    ) {
      return data.error;
    }
  }

  return "Não foi possível enviar a mensagem. Tente novamente.";
}

export default function AssistenteScreen() {
  const router = useRouter();
  const empresaId = useSelectedEmpresaId();
  const mutation = useSendChatMessage();
  const { reset: resetMutation } = mutation;
  const scrollRef = useRef<ScrollView>(null);
  const [conversationId, setConversationId] = useState<string>();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatViewMessage[]>([]);
  const [error, setError] = useState<string>();

  function resetConversation() {
    setConversationId(undefined);
    setMessages([]);
    setInput("");
    setError(undefined);
    resetMutation();
  }

  useEffect(() => {
    setConversationId(undefined);
    setMessages([]);
    setInput("");
    setError(undefined);
    resetMutation();
  }, [empresaId, resetMutation]);

  async function submitPrompt(rawText: string) {
    const message = rawText.trim();
    if (!message || mutation.isPending || !empresaId) return;

    const userMessage: ChatViewMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: message,
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setError(undefined);

    try {
      const response = await mutation.mutateAsync({
        message,
        empresaId,
        ...(conversationId ? { conversationId } : {}),
      });
      setConversationId(response.conversationId);
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${response.conversationId}-${Date.now()}`,
          role: "assistant",
          content: response.message,
          status: response.status,
          intent: response.intent,
          queryBlocks: extractQueryBlocks(response),
          report: extractGeneratedReport(response),
        },
      ]);
    } catch (requestError) {
      setError(errorMessageOf(requestError));
    }
  }

  const isInputDisabled = mutation.isPending || !empresaId;
  const canSend = Boolean(input.trim()) && !isInputDisabled;

  return (
    <View className="min-h-0 flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="justify-center">
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Assistente
          </Text>
          <Text className="mt-1 text-sm font-normal text-zinc-700">
            Consulte os dados de manutenção da empresa selecionada.
          </Text>
        </View>

        <View className="flex-row flex-wrap items-center gap-2.5">
          <Pressable
            accessibilityLabel="Abrir relatórios"
            onPress={() => router.push("/relatorios")}
            className="flex-row items-center gap-2 rounded-none border border-zinc-300 bg-white px-4 py-2.5 hover:bg-zinc-100 active:bg-zinc-200"
          >
            <Icon as={FileText} size={18} className="text-zinc-950" />
            <Text className="text-sm font-bold uppercase tracking-wider text-zinc-950">
              Relatórios
            </Text>
          </Pressable>

          <Pressable
            onPress={resetConversation}
            className="flex-row items-center gap-2 rounded-none border border-brand bg-brand px-4 py-2.5 hover:bg-brand/90 active:bg-brand/80"
          >
            <Icon as={Plus} size={18} className="text-white" />
            <Text className="text-sm font-bold uppercase tracking-wider text-white">
              Nova conversa
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="min-h-0 w-full flex-1 gap-3.5 px-5 py-5 md:px-6">
        <Card className="min-h-0 flex-1 overflow-hidden rounded-none border border-zinc-300 bg-white py-0">
          <CardContent className="min-h-0 flex-1 px-0 py-0">
            <ScrollView
              ref={scrollRef}
              className="min-h-0 flex-1"
              contentContainerClassName="flex-grow gap-4 px-5 py-5 md:px-7"
              onContentSizeChange={() =>
                scrollRef.current?.scrollToEnd({ animated: true })
              }
            >
              {messages.length === 0 ? (
                <ChatEmptyState
                  disabled={isInputDisabled}
                  onSelectPrompt={submitPrompt}
                />
              ) : (
                messages.map((message) =>
                  message.role === "user" ? (
                    <UserMessage key={message.id} message={message} />
                  ) : (
                    <AssistantMessage key={message.id} message={message} />
                  ),
                )
              )}

              {mutation.isPending ? <ChatTypingIndicator /> : null}
            </ScrollView>
          </CardContent>
        </Card>

        {error ? (
          <View className="rounded-none border border-red-600/40 bg-red-600/10 px-4 py-3">
            <Text className="text-sm font-bold text-red-700">{error}</Text>
          </View>
        ) : null}

        {!empresaId ? (
          <Text className={cn("text-sm font-bold text-red-700")}>
            Selecione uma empresa antes de iniciar a conversa.
          </Text>
        ) : null}

        <ChatInputBar
          value={input}
          disabled={isInputDisabled}
          canSend={canSend}
          onChangeText={setInput}
          onSend={() => submitPrompt(input)}
        />
      </View>
    </View>
  );
}