import { useState } from "react";
import { View, Text, FlatList, Pressable, TextInput, Alert, Modal } from "react-native";
import { useRouter } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUsuarios, useDeleteUsuario, useResetSenha } from "@/features/usuarios/usuarios.hooks";
import { useEmpresaStore } from "@/store/empresa-store";
import { resetSenhaSchema, type ResetSenhaFormData, PERFIS } from "@/features/usuarios/usuarios.schemas";
import type { PerfilUsuario } from "@/features/usuarios/usuarios.types";
import { RoleGate } from "@/components/domain/role-gate";
import { EmptyState } from "@/components/feedback/empty-state";

type EstiloStatusUsuario = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILO_ATIVO: EstiloStatusUsuario = {
  backgroundColor: "#DCFCE7",
  borderColor: "#86EFAC",
  textColor: "#14532D",
};

const ESTILO_INATIVA: EstiloStatusUsuario = {
  backgroundColor: "#F4F4F5",
  borderColor: "#D4D4D8",
  textColor: "#27272A",
};

const ESTILO_PERFIL: EstiloStatusUsuario = {
  backgroundColor: "#F4F4F5",
  borderColor: "#D4D4D8",
  textColor: "#27272A",
};

export default function UsuariosScreen() {
  const router = useRouter();
  const { empresaId } = useEmpresaStore();
  const [search, setSearch] = useState("");
  const [perfilFiltro, setPerfilFiltro] = useState<PerfilUsuario | undefined>();
  const [ativo, setAtivo] = useState<boolean | undefined>(undefined);
  const [resetId, setResetId] = useState<string | null>(null);

  const { data: usuarios, isLoading, isError, refetch } = useUsuarios({
    empresaId: empresaId ?? undefined,
    search: search.trim() || undefined,
    perfil: perfilFiltro,
    ativo,
  });
  const { mutate: deleteUsuario } = useDeleteUsuario();
  const { mutate: resetSenha, isPending: isResetting } = useResetSenha(resetId ?? "");

  const { control, handleSubmit, reset, formState: { errors } } = useForm<ResetSenhaFormData>({
    resolver: zodResolver(resetSenhaSchema),
  });

  function handleInativar(id: string) {
    Alert.alert("Inativar usuário", "Confirmar inativação?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Inativar", style: "destructive", onPress: () => deleteUsuario(id) },
    ]);
  }

  function onSubmitReset(data: ResetSenhaFormData) {
    if (!resetId) return;
    resetSenha(
      { novaSenha: data.novaSenha },
      {
        onSuccess: () => {
          Alert.alert("Sucesso", "Senha redefinida.");
          setResetId(null);
          reset();
        },
        onError: () => Alert.alert("Erro", "Não foi possível redefinir a senha."),
      }
    );
  }

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="flex-1 justify-center">
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Usuários
          </Text>
          <Text className="mt-1 text-base font-medium text-zinc-700">
            Gerenciamento de contas, perfis e acessos do sistema.
          </Text>
        </View>

        <RoleGate perfis={["ADMIN"]}>
          <Pressable
            onPress={() => router.push("/(protected)/cadastros/usuario-novo")}
            className="rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
          >
            <Text className="text-sm font-bold uppercase tracking-wider text-white">
              Novo usuário
            </Text>
          </Pressable>
        </RoleGate>
      </View>

      <View className="flex-1 px-5 py-5 md:px-6">
        <TextInput
          placeholder="Buscar por nome ou e-mail..."
          placeholderTextColor="#71717A"
          value={search}
          onChangeText={setSearch}
          className="mb-3.5 rounded-none border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-normal text-zinc-950"
        />

        {/* Filtro por perfil */}
        <View className="mb-3 flex-row flex-wrap gap-2">
          <Pressable
            onPress={() => setPerfilFiltro(undefined)}
            style={
              perfilFiltro === undefined
                ? { backgroundColor: "#EA580C", borderColor: "#EA580C" }
                : { backgroundColor: "#FFFFFF", borderColor: "#D4D4D8" }
            }
            className="rounded-none border px-3.5 py-1.5"
          >
            <Text
              style={{ color: perfilFiltro === undefined ? "#FFFFFF" : "#18181B" }}
              className="rounded-none text-xs font-bold uppercase tracking-wider"
            >
              Todos
            </Text>
          </Pressable>
          {PERFIS.map((p) => {
            const selecionado = perfilFiltro === p;

            return (
              <Pressable
                key={p}
                onPress={() => setPerfilFiltro(p as PerfilUsuario)}
                style={
                  selecionado
                    ? { backgroundColor: "#EA580C", borderColor: "#EA580C" }
                    : { backgroundColor: "#FFFFFF", borderColor: "#D4D4D8" }
                }
                className="rounded-none border px-3.5 py-1.5"
              >
                <Text
                  style={{ color: selecionado ? "#FFFFFF" : "#18181B" }}
                  className="rounded-none text-xs font-bold uppercase tracking-wider"
                >
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Filtro ativo/inativo */}
        <View className="mb-4 flex-row flex-wrap gap-2">
          {[
            { label: "Todos", value: undefined },
            { label: "Ativos", value: true },
            { label: "Inativos", value: false },
          ].map((op) => {
            const selecionado = ativo === op.value;

            return (
              <Pressable
                key={String(op.value)}
                onPress={() => setAtivo(op.value)}
                style={
                  selecionado
                    ? { backgroundColor: "#EA580C", borderColor: "#EA580C" }
                    : { backgroundColor: "#FFFFFF", borderColor: "#D4D4D8" }
                }
                className="rounded-none border px-3.5 py-1.5"
              >
                <Text
                  style={{ color: selecionado ? "#FFFFFF" : "#18181B" }}
                  className="rounded-none text-xs font-bold uppercase tracking-wider"
                >
                  {op.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading && (
          <Text className="py-4 text-center text-base font-medium text-zinc-900">
            Carregando...
          </Text>
        )}

        {isError && (
          <View className="items-center py-6">
            <Text className="text-center text-base font-semibold text-zinc-950">
              Erro ao carregar usuários.
            </Text>
            <Pressable
              onPress={() => refetch()}
              className="mt-3 rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
            >
              <Text className="text-sm font-bold uppercase tracking-wider text-white">
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        )}

        <FlatList
          data={usuarios ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3.5 pb-8"
          renderItem={({ item }) => {
            const estiloStatus = item.ativo ? ESTILO_ATIVO : ESTILO_INATIVA;

            return (
              <View className="rounded-none border border-zinc-300 bg-white p-5">
                <View className="mb-1 flex-row flex-wrap items-center justify-between gap-2">
                  <Text className="text-lg font-bold text-zinc-950">
                    {item.nome}
                  </Text>
                  <View
                    style={{
                      backgroundColor: estiloStatus.backgroundColor,
                      borderColor: estiloStatus.borderColor,
                    }}
                    className="self-start rounded-none border px-2.5 py-1"
                  >
                    <Text
                      style={{ color: estiloStatus.textColor }}
                      className="rounded-none text-xs font-bold uppercase tracking-wider"
                    >
                      {item.ativo ? "Ativo" : "Inativo"}
                    </Text>
                  </View>
                </View>

                <Text className="text-sm font-semibold text-zinc-600">
                  {item.email}
                </Text>

                <View
                  style={{
                    backgroundColor: ESTILO_PERFIL.backgroundColor,
                    borderColor: ESTILO_PERFIL.borderColor,
                  }}
                  className="mt-2 self-start rounded-none border px-2.5 py-1"
                >
                  <Text
                    style={{ color: ESTILO_PERFIL.textColor }}
                    className="rounded-none text-xs font-bold uppercase tracking-wider"
                  >
                    {item.perfil}
                  </Text>
                </View>

                <View className="mt-3 flex-row flex-wrap items-center gap-4">
                  <RoleGate perfis={["ADMIN"]}>
                    <Pressable
                      onPress={() =>
                        router.push(`/(protected)/cadastros/usuario-editar?id=${item.id}`)
                      }
                    >
                      <Text className="text-sm font-semibold uppercase tracking-wider text-brand hover:underline">
                        Editar
                      </Text>
                    </Pressable>
                  </RoleGate>
                  <RoleGate perfis={["ADMIN"]}>
                    <Pressable
                      onPress={() => {
                        setResetId(item.id);
                        reset();
                      }}
                    >
                      <Text className="text-sm font-semibold uppercase tracking-wider text-zinc-800 hover:text-zinc-950 hover:underline">
                        Resetar senha
                      </Text>
                    </Pressable>
                  </RoleGate>
                  <RoleGate perfis={["ADMIN"]}>
                    <Pressable onPress={() => handleInativar(item.id)}>
                      <Text className="text-sm font-semibold uppercase tracking-wider text-zinc-700 hover:text-zinc-950 hover:underline">
                        Inativar
                      </Text>
                    </Pressable>
                  </RoleGate>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            !isLoading && !isError ? (
              <EmptyState
                title="Nenhum usuário encontrado"
                description="Cadastre um usuário para começar."
              />
            ) : null
          }
        />

        {/* Modal reset de senha */}
        <Modal visible={!!resetId} transparent animationType="fade">
          <View className="flex-1 items-center justify-center bg-black/50 p-4">
            <View className="w-full max-w-sm rounded-none border border-zinc-300 border-t-[3px] border-t-brand bg-white p-6">
              <Text className="mb-4 text-lg font-black uppercase tracking-wide text-zinc-950">
                Redefinir senha
              </Text>

              <Text className="mb-1 text-sm font-normal text-zinc-800">
                Nova senha
              </Text>
              <Controller
                control={control}
                name="novaSenha"
                render={({ field }) => (
                  <TextInput
                    secureTextEntry
                    value={field.value}
                    onChangeText={field.onChange}
                    className="mb-1 rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm font-normal text-zinc-950"
                  />
                )}
              />
              {errors.novaSenha && (
                <Text className="mb-2 text-xs font-normal text-zinc-700">
                  {errors.novaSenha.message}
                </Text>
              )}

              <Text className="mb-1 text-sm font-normal text-zinc-800">
                Confirmação
              </Text>
              <Controller
                control={control}
                name="confirmacao"
                render={({ field }) => (
                  <TextInput
                    secureTextEntry
                    value={field.value}
                    onChangeText={field.onChange}
                    className="mb-1 rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm font-normal text-zinc-950"
                  />
                )}
              />
              {errors.confirmacao && (
                <Text className="mb-4 text-xs font-normal text-zinc-700">
                  {errors.confirmacao.message}
                </Text>
              )}

              <View className="mt-3 flex-row gap-3">
                <Pressable
                  onPress={() => {
                    setResetId(null);
                    reset();
                  }}
                  className="flex-1 items-center rounded-none border border-zinc-300 bg-white py-2 hover:bg-zinc-100 active:bg-zinc-200"
                >
                  <Text className="text-xs font-bold uppercase tracking-wider text-zinc-950">
                    Cancelar
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleSubmit(onSubmitReset)}
                  disabled={isResetting}
                  className="flex-1 items-center rounded-none border border-brand bg-brand py-2 hover:bg-brand/90 active:bg-brand/80 disabled:opacity-50"
                >
                  <Text className="text-xs font-bold uppercase tracking-wider text-white">
                    {isResetting ? "Salvando..." : "Confirmar"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}