import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  View,
} from "react-native";
import { Redirect, useRouter } from "expo-router";

import { AuditoriaFiltros } from "@/features/auditoria/auditoria-filtros";
import { useAuditorias } from "@/features/auditoria/auditoria.hooks";
import type {
  LogAuditoria,
  TipoAcaoAuditoria,
} from "@/features/auditoria/auditoria.types";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { formatDateTime } from "@/lib/dates";
import { useAuthStore } from "@/store/auth-store";
import { useEmpresaStore } from "@/store/empresa-store";

const ACAO_LABELS: Record<TipoAcaoAuditoria, string> = {
  CRIACAO: "Criação",
  ALTERACAO: "Alteração",
  EXCLUSAO: "Exclusão",
  LOGIN: "Login",
  LOGOUT: "Logout",
  ENCERRAMENTO_OS: "Encerramento de O.S.",
  CANCELAMENTO_OS: "Cancelamento de O.S.",
};

const ENTIDADE_LABELS: Record<string, string> = {
  empresas: "Empresa",
  localizacoes: "Localização",
  usuarios: "Usuário",
  ativos: "Ativo",
  "ordens-servico": "Ordem de serviço",
  "paradas-ativos": "Parada de ativo",
  materiais: "Material",
  "ordens-servico-materiais": "Material de O.S.",
  "apontamentos-os": "Apontamento de O.S.",
  alertas: "Alerta",
  relatorio_ia: "Relatório de IA",
};

type EstiloAcao = {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
};

const ESTILO_NEUTRO: EstiloAcao = {
  backgroundColor: "#F4F4F5",
  borderColor: "#D4D4D8",
  textColor: "#27272A",
};

const ESTILO_CRIACAO: EstiloAcao = {
  backgroundColor: "#DCFCE7",
  borderColor: "#86EFAC",
  textColor: "#14532D",
};

const ESTILO_ALTERACAO: EstiloAcao = {
  backgroundColor: "#FFEDD5",
  borderColor: "#FDBA74",
  textColor: "#7C2D12",
};

const ESTILO_PERIGO: EstiloAcao = {
  backgroundColor: "#FEE2E2",
  borderColor: "#FCA5A5",
  textColor: "#7F1D1D",
};

const ESTILO_SESSAO: EstiloAcao = {
  backgroundColor: "#DBEAFE",
  borderColor: "#93C5FD",
  textColor: "#1E3A8A",
};

function getEstiloAcao(acao: TipoAcaoAuditoria): EstiloAcao {
  switch (acao) {
    case "CRIACAO":
      return ESTILO_CRIACAO;

    case "EXCLUSAO":
    case "CANCELAMENTO_OS":
      return ESTILO_PERIGO;

    case "ALTERACAO":
    case "ENCERRAMENTO_OS":
      return ESTILO_ALTERACAO;

    case "LOGIN":
    case "LOGOUT":
      return ESTILO_SESSAO;

    default:
      return ESTILO_NEUTRO;
  }
}

function AuditoriaCard({
  log,
  onViewDetails,
}: {
  log: LogAuditoria;
  onViewDetails: () => void;
}) {
  const estiloAcao = getEstiloAcao(log.acao);

  return (
    <Card className="mb-3.5 gap-4 rounded-none border border-zinc-300 bg-white py-4">
      <CardHeader className="flex-row items-start justify-between gap-3 px-5">
        <View className="min-w-0 flex-1">
          <CardTitle className="text-lg font-bold text-zinc-950">
            {ENTIDADE_LABELS[log.entidade] ?? log.entidade}
          </CardTitle>

          <Text className="mt-1 text-sm font-bold text-zinc-700">
            {formatDateTime(log.createdAt)}
          </Text>
        </View>

        <View
          style={{
            backgroundColor: estiloAcao.backgroundColor,
            borderColor: estiloAcao.borderColor,
          }}
          className="self-start rounded-none border px-2.5 py-1"
        >
          <Text
            style={{ color: estiloAcao.textColor }}
            className="rounded-none text-xs font-extrabold uppercase tracking-wider"
          >
            {ACAO_LABELS[log.acao]}
          </Text>
        </View>
      </CardHeader>

      <CardContent className="gap-3 px-5">
        <View>
          <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-600">
            Usuário
          </Text>
          <Text className="mt-0.5 text-base font-bold text-zinc-950">
            {log.usuario?.nome ?? "Sistema"}
          </Text>

          {log.usuario?.email ? (
            <Text className="text-sm font-semibold text-zinc-700">
              {log.usuario.email}
            </Text>
          ) : null}
        </View>

        <View>
          <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-600">
            ID da entidade
          </Text>
          <Text
            numberOfLines={1}
            className="mt-0.5 text-sm font-bold text-zinc-900"
          >
            {log.entidadeId}
          </Text>
        </View>
      </CardContent>

      <CardFooter className="justify-end px-5">
        <Pressable
          onPress={onViewDetails}
          className="rounded-none border border-zinc-300 bg-white px-4 py-2 hover:bg-zinc-100 active:bg-zinc-200"
        >
          <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-950">
            Ver detalhes
          </Text>
        </Pressable>
      </CardFooter>
    </Card>
  );
}

function AuditoriaList({ empresaId }: { empresaId?: string }) {
  const router = useRouter();

  const [usuarioId, setUsuarioId] = useState<string | undefined>();
  const [entidade, setEntidade] = useState<string | undefined>();
  const [acao, setAcao] = useState<TipoAcaoAuditoria | undefined>();

  const {
    data: auditorias,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useAuditorias({
    empresaId,
    usuarioId,
    entidade,
    acao,
    limit: 100,
  });

  function clearFilters() {
    setUsuarioId(undefined);
    setEntidade(undefined);
    setAcao(undefined);
  }

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-[84px] flex-row flex-wrap items-center justify-between gap-4 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
        <View className="flex-1 justify-center">
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Auditoria
          </Text>
          <Text className="mt-1 text-sm font-semibold text-zinc-700">
            Consulte as alterações relevantes realizadas no sistema.
          </Text>
        </View>
      </View>

      <View className="w-full flex-1 px-5 py-5 md:px-6">
        <View className="mb-4">
          <AuditoriaFiltros
            empresaId={empresaId}
            usuarioId={usuarioId}
            entidade={entidade}
            acao={acao}
            onUsuarioIdChange={setUsuarioId}
            onEntidadeChange={setEntidade}
            onAcaoChange={setAcao}
            onClear={clearFilters}
          />
        </View>

        {isLoading ? (
          <View className="flex-1 items-center justify-center gap-3">
            <ActivityIndicator />
            <Text className="text-base font-bold text-zinc-900">
              Carregando registros de auditoria...
            </Text>
          </View>
        ) : null}

        {isError ? (
          <View className="flex-1 items-center justify-center gap-3">
            <Text className="text-center text-base font-extrabold text-zinc-950">
              Não foi possível carregar os registros de auditoria.
            </Text>

            <Pressable
              onPress={() => refetch()}
              className="rounded-none border border-brand bg-brand px-5 py-2.5 hover:bg-brand/90 active:bg-brand/80"
            >
              <Text className="text-sm font-extrabold uppercase tracking-wider text-white">
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        ) : null}

        {!isLoading && !isError ? (
          <FlatList
            data={auditorias ?? []}
            keyExtractor={(item) => item.id}
            refreshing={isFetching}
            onRefresh={refetch}
            renderItem={({ item }) => (
              <AuditoriaCard
                log={item}
                onViewDetails={() =>
                  router.push(`/(protected)/auditoria/${item.id}`)
                }
              />
            )}
            ListEmptyComponent={
              <View className="items-center rounded-none border border-dashed border-zinc-300 bg-white p-8">
                <Text className="text-base font-extrabold text-zinc-950">
                  Nenhum registro encontrado
                </Text>
                <Text className="mt-1 text-center text-sm font-semibold text-zinc-700">
                  Altere os filtros ou aguarde novas operações no sistema.
                </Text>
              </View>
            }
            contentContainerClassName="pb-8"
          />
        ) : null}
      </View>
    </View>
  );
}

export default function AuditoriaScreen() {
  const user = useAuthStore((state) => state.user);
  const selectedEmpresaId = useEmpresaStore(
    (state) => state.empresaId,
  );

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!["ADMIN", "GESTOR"].includes(user.perfil)) {
    return <Redirect href="/403" />;
  }

  const empresaId =
    user.perfil === "ADMIN"
      ? selectedEmpresaId ?? undefined
      : user.empresaId ?? undefined;

  return <AuditoriaList empresaId={empresaId} />;
}