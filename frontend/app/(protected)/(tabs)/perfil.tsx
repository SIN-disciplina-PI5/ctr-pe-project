import React from "react";
import { View, Alert, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useEmpresa } from "@/features/empresas/empresas.hooks";
import { authService } from "@/infrastructure/auth/auth.service";
import {
  clearSession,
  getRefreshToken,
} from "@/infrastructure/storage/token-storage";
import { useAuthStore } from "@/store/auth-store";
import { useEmpresaStore } from "@/store/empresa-store";

function LinhaPerfil({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between gap-3 py-2">
      <Text className="text-base font-normal text-zinc-700">{label}</Text>
      <Text className="flex-1 text-right text-base font-semibold text-zinc-950">
        {value}
      </Text>
    </View>
  );
}

export default function PerfilScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const setEmpresaId = useEmpresaStore((state) => state.setEmpresaId);

  const { data: empresa } = useEmpresa(user?.empresaId ?? "");

  async function handleLogout() {
    try {
      const refreshToken = await getRefreshToken();

      if (refreshToken) {
        await authService.logout(refreshToken);
      }
    } catch {
      Alert.alert(
        "Aviso",
        "A sessão local será encerrada mesmo sem resposta do servidor.",
      );
    } finally {
      await clearSession();
      clearAuth();
      setEmpresaId(null);
      router.replace("/(auth)/login");
    }
  }

  const initials = user?.nome
    ? user.nome
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : "??";

  const nomeEmpresa = user?.empresaId
    ? (empresa?.nome ?? "Carregando...")
    : "ADMIN GLOBAL";

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="min-h-full w-full"
    >
      <View className="w-full flex-1">
        <View className="gap-1.5 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-5">
          <Text className="text-xs font-bold uppercase tracking-wider text-zinc-700">
            Conta e sessão
          </Text>
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Meu Perfil
          </Text>
          <Text className="text-sm font-normal text-zinc-700">
            Informações da sua conta e opções de acesso no sistema.
          </Text>
        </View>

        <View className="w-full max-w-2xl gap-4 px-5 py-5 md:px-6 lg:gap-5">
          <Card className="rounded-none border border-zinc-300 bg-white py-5">
            <CardContent className="flex-row items-center gap-4 px-6">
              <View className="h-16 w-16 shrink-0 items-center justify-center rounded-none bg-brand">
                <Text className="text-xl font-bold tracking-wider text-white">
                  {initials}
                </Text>
              </View>

              <View className="flex-1 gap-1">
                <Text className="text-xl font-bold text-zinc-950">
                  {user?.nome ?? "Usuário"}
                </Text>
                <Text className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                  {user?.perfil ?? "SEM PERFIL"}
                </Text>
              </View>
            </CardContent>
          </Card>

          <Card className="rounded-none border border-zinc-300 bg-white py-5">
            <CardHeader className="px-6">
              <CardTitle className="text-lg font-bold uppercase tracking-wide text-zinc-950">
                Dados da conta
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <LinhaPerfil label="E-mail" value={user?.email ?? "—"} />
              <LinhaPerfil label="Empresa" value={nomeEmpresa} />
              <LinhaPerfil
                label="Status"
                value={user?.ativo ? "ATIVO" : "INATIVO"}
              />
            </CardContent>
          </Card>

          <View className="flex-row flex-wrap items-center justify-between gap-3 pt-1">
            <Pressable
              onPress={() => router.push("/sobre")}
              className="rounded-none border border-zinc-300 bg-white px-5 py-3 hover:bg-zinc-100 active:bg-zinc-200"
            >
              <Text className="text-sm font-bold uppercase tracking-wider text-zinc-950">
                Sobre o Projeto
              </Text>
            </Pressable>

            <Pressable
              onPress={handleLogout}
              className="rounded-none border border-red-700 bg-red-600 px-5 py-3 hover:bg-red-700 active:bg-red-800"
            >
              <Text className="text-sm font-bold uppercase tracking-wider text-white">
                Sair do Sistema
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}