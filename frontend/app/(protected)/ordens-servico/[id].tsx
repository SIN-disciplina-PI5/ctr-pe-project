import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";

import { PermissionGate } from "@/components/domain/permission-gate";
import { OrdemServicoActions } from "@/components/domain/ordem-servico-actions";
import { PrioridadeBadge } from "@/components/domain/prioridade-badge";
import { StatusBadge } from "@/components/domain/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { TIPO_OS_LABEL } from "@/constants/status";
import { useOrdemServico } from "@/features/ordens-servico/ordens-servico.hooks";
import { OSDiagnosticoIACard } from "@/features/ordens-servico/os-diagnostico-ia-card";
import { OSMateriaisLista } from "@/features/ordens-servico/os-materiais-lista";
import { ModalAdicionarMaterial } from "@/features/ordens-servico/modal-adicionar-material";
import { formatDateTime } from "@/lib/dates";
import { OSApontamentosLista } from "@/features/ordens-servico/os-apontamentos-lista";

function Linha({ label, value }: { label: string; value?: string | null }) {
  return (
    <View className="flex-row items-center justify-between gap-3 py-2">
      <Text className="text-lg font-normal text-zinc-700">{label}</Text>
      <Text className="flex-1 text-right text-lg font-semibold text-zinc-950">
        {value ?? "—"}
      </Text>
    </View>
  );
}

export default function OrdemServicoDetalheScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: os, isLoading, isError, refetch } = useOrdemServico(id);
  const [addMaterialOSId, setAddMaterialOSId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (isError || !os) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-6">
        <Text className="text-lg font-normal text-zinc-700">
          Não foi possível carregar a ordem de serviço.
        </Text>
        <Button variant="outline" size="sm" onPress={() => refetch()}>
          <Text>Tentar novamente</Text>
        </Button>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="min-h-full w-full"
    >
      <View className="w-full flex-1">
        <View className="gap-2 rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-5">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text className="text-base font-bold uppercase tracking-wider text-zinc-700">
              {os.numero}
            </Text>
            <StatusBadge status={os.status} />
          </View>

          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            {os.titulo}
          </Text>

          <View className="mt-0.5 flex-row flex-wrap items-center gap-2.5">
            <PrioridadeBadge prioridade={os.prioridade} />
            <Text className="text-lg font-semibold text-zinc-700">
              {TIPO_OS_LABEL[os.tipo]}
            </Text>
          </View>
        </View>

        <View className="w-full flex-1 gap-4 px-5 py-5 md:px-6 lg:gap-5">
          <Card className="rounded-none border border-zinc-300 bg-white py-5">
            <CardHeader className="px-6">
              <CardTitle className="text-xl font-bold uppercase tracking-wide text-zinc-950">
                Descrição
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <Text className="text-lg font-normal text-zinc-800">
                {os.descricao}
              </Text>
            </CardContent>
          </Card>

          <OSDiagnosticoIACard ordemServicoId={os.id} />

          <Card className="rounded-none border border-zinc-300 bg-white py-5">
            <CardHeader className="px-6">
              <CardTitle className="text-xl font-bold uppercase tracking-wide text-zinc-950">
                Informações
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <Linha
                label="Ativo"
                value={os.ativo ? `${os.ativo.codigo} · ${os.ativo.nome}` : null}
              />
              <Linha label="Responsável" value={os.responsavel?.nome} />
              <Linha label="Aberta em" value={formatDateTime(os.abertaEm)} />
              <Linha label="Iniciada em" value={formatDateTime(os.iniciadaEm)} />
              <Linha label="Prazo" value={formatDateTime(os.prazoEm)} />
              <Linha label="Encerrada em" value={formatDateTime(os.encerradaEm)} />
              <Linha
                label="Custo total (materiais)"
                value={
                  os.custoTotal != null
                    ? `R$ ${Number(os.custoTotal).toFixed(2)}`
                    : null
                }
              />
            </CardContent>
          </Card>

          {os.diagnostico || os.solucao ? (
            <Card className="rounded-none border border-zinc-300 bg-white py-5">
              <CardHeader className="px-6">
                <CardTitle className="text-xl font-bold uppercase tracking-wide text-zinc-950">
                  Diagnóstico e solução
                </CardTitle>
              </CardHeader>
              <CardContent className="gap-2 px-6">
                <Linha label="Diagnóstico" value={os.diagnostico} />
                <Linha label="Solução" value={os.solucao} />
              </CardContent>
            </Card>
          ) : null}

          <Card className="rounded-none border border-zinc-300 bg-white py-5">
            <CardHeader className="px-6">
              <CardTitle className="text-xl font-bold uppercase tracking-wide text-zinc-950">
                Materiais
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <OSMateriaisLista
                ordemServicoId={os.id}
                onAddPress={() => setAddMaterialOSId(os.id)}
              />
            </CardContent>
          </Card>

          <Card className="rounded-none border border-zinc-300 bg-white py-5">
            <CardHeader className="px-6">
              <CardTitle className="text-xl font-bold uppercase tracking-wide text-zinc-950">
                Apontamentos
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <OSApontamentosLista ordemServicoId={os.id} />
            </CardContent>
          </Card>

          <View className="flex-row flex-wrap items-center justify-end gap-3 pt-1 md:flex-nowrap">
            <View className="flex-row items-center gap-3 self-start md:self-auto">
              <OrdemServicoActions ordemServico={os} />
            </View>

            <PermissionGate permission="workOrdersManage">
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/ordens-servico/[id]-editar",
                    params: { id: os.id },
                  })
                }
                className="w-auto shrink-0 self-start rounded-none border border-zinc-300 bg-white px-5 py-2.5 hover:bg-zinc-100 active:bg-zinc-200 md:self-auto"
              >
                <Text className="text-sm font-bold uppercase tracking-wider text-zinc-950">
                  Editar
                </Text>
              </Pressable>
            </PermissionGate>
          </View>
        </View>
      </View>

      <ModalAdicionarMaterial
        ordemServicoId={addMaterialOSId}
        empresaId={os.empresaId}
        onClose={() => setAddMaterialOSId(null)}
      />
    </ScrollView>
  );
}