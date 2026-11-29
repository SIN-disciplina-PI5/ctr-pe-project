import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { FileDown, RefreshCw } from "lucide-react-native";

import { PermissionRoute } from "@/components/domain/permission-gate";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { RelatorioCard } from "@/features/relatorios/relatorio-card";
import { RelatorioForm } from "@/features/relatorios/relatorio-form";
import { useBaixarRelatorio, useRelatorios } from "@/features/relatorios/relatorios.hooks";
import { DownloadUnavailableError } from "@/features/relatorios/relatorios.service";
import type { ReportJob, ReportJobStatus } from "@/features/relatorios/relatorios.types";
import {
  apiErrorMessage,
  REPORT_POLLING_MS,
  REPORT_STATUS_LABEL,
} from "@/features/relatorios/relatorios.utils";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { notify } from "@/store/toast-store";

const PAGE_SIZE = 10;
const FILTROS: Array<ReportJobStatus | "all"> = ["all", "queued", "running", "done", "failed"];
const FILTRO_LABEL: Record<ReportJobStatus | "all", string> = {
  all: "Todos",
  ...REPORT_STATUS_LABEL,
};

export default function RelatoriosScreen() {
  return (
    <PermissionRoute permission="reportsUse">
      <RelatoriosContent />
    </PermissionRoute>
  );
}

function RelatoriosContent() {
  const empresaId = useAuthStore((state) => state.user?.empresaId);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="min-h-full w-full"
    >
      <View className="w-full flex-1">
        <View className="min-h-[84px] justify-center rounded-none border-b border-zinc-300 border-t-[3px] border-t-brand bg-white px-6 py-4">
          <Text className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
            Relatórios
          </Text>
          <Text className="mt-1 text-sm font-normal text-zinc-700">
            Solicite PDFs da operação e baixe quando estiverem prontos.
          </Text>
        </View>

        <View className="w-full flex-1 gap-4 px-5 py-5 md:px-6 lg:gap-5">
          {empresaId ? (
            <>
              <RelatorioForm />
              <RelatoriosLista />
            </>
          ) : (
            <View className="rounded-none border border-zinc-300 bg-white p-8">
              <EmptyState
                icon={FileDown}
                title="Relatórios indisponíveis para este usuário"
                description="Entre com um usuário vinculado a uma empresa para solicitar relatórios."
              />
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function RelatoriosLista() {
  const [status, setStatus] = useState<ReportJobStatus | "all">("all");
  const [page, setPage] = useState(1);
  const lista = useRelatorios({
    page,
    pageSize: PAGE_SIZE,
    ...(status === "all" ? {} : { status }),
  });
  const baixar = useBaixarRelatorio();

  const totalPages = Math.max(1, Math.ceil((lista.data?.total ?? 0) / PAGE_SIZE));

  function filtrar(novo: ReportJobStatus | "all") {
    setStatus(novo);
    setPage(1);
  }

  function onDownload(job: ReportJob) {
    baixar.mutate(job, {
      onError: (error) =>
        notify.error(
          "Não foi possível baixar o relatório",
          error instanceof DownloadUnavailableError
            ? error.message
            : apiErrorMessage(error, "Tente novamente em instantes."),
        ),
    });
  }

  return (
    <View className="gap-4 rounded-none border border-zinc-300 bg-white p-6">
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Text className="text-lg font-bold uppercase tracking-wide text-zinc-950">
          Meus relatórios
        </Text>

        <View className="flex-row items-center gap-3">
          {lista.data?.hasActiveJobs ? (
            <View className="flex-row items-center gap-2" accessibilityLiveRegion="polite">
              <ActivityIndicator size="small" color="#d65a15" />
              <Text className="text-xs font-normal text-zinc-700">
                Atualiza a cada {REPORT_POLLING_MS / 1000}s
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => lista.refetch()}
            disabled={lista.isFetching}
            accessibilityLabel="Atualizar lista de relatórios"
            className="flex-row items-center gap-2 rounded-none border border-zinc-300 bg-white px-4 py-2 hover:bg-zinc-100 active:bg-zinc-200 disabled:opacity-50"
          >
            <Icon as={RefreshCw} size={16} className="text-zinc-950" />
            <Text className="text-xs font-bold uppercase tracking-wider text-zinc-950">
              Atualizar
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2">
        {FILTROS.map((filtro) => {
          const selecionado = filtro === status;
          return (
            <Pressable
              key={filtro}
              onPress={() => filtrar(filtro)}
              accessibilityRole="button"
              accessibilityState={{ selected: selecionado }}
              className={cn(
                "rounded-none border px-4 py-2",
                selecionado
                  ? "border-brand bg-brand"
                  : "border-zinc-300 bg-white hover:bg-zinc-100 active:bg-zinc-200",
              )}
            >
              <Text
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  selecionado ? "text-white" : "text-zinc-900",
                )}
              >
                {FILTRO_LABEL[filtro]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {lista.isLoading ? (
        <View className="items-center gap-3 py-10">
          <ActivityIndicator color="#d65a15" />
          <Text className="text-sm font-medium text-zinc-700">
            Carregando relatórios...
          </Text>
        </View>
      ) : null}

      {lista.isError ? (
        <View className="items-center gap-3 rounded-none border border-red-300 bg-red-50 p-6">
          <Text className="text-center text-sm font-bold text-red-700">
            {apiErrorMessage(lista.error, "Não foi possível carregar os relatórios.")}
          </Text>
          <Button variant="outline" onPress={() => lista.refetch()}>
            <Text>Tentar novamente</Text>
          </Button>
        </View>
      ) : null}

      {lista.data && !lista.isError ? (
        <>
          {lista.data.items.length === 0 ? (
            <View className="rounded-none border border-zinc-300 bg-zinc-50 py-8">
              <EmptyState
                icon={FileDown}
                title="Nenhum relatório encontrado"
                description={
                  status === "all"
                    ? "Use o formulário acima para solicitar o primeiro relatório."
                    : "Não há relatórios com este status."
                }
              />
            </View>
          ) : (
            <View className="gap-3">
              {lista.data.items.map((job) => (
                <RelatorioCard
                  key={job.id}
                  job={job}
                  downloading={baixar.isPending && baixar.variables?.id === job.id}
                  onDownload={onDownload}
                />
              ))}
            </View>
          )}

          {totalPages > 1 ? (
            <View className="flex-row items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onPress={() => setPage((atual) => atual - 1)}
              >
                <Text>Anterior</Text>
              </Button>
              <Text className="text-sm font-semibold text-zinc-700">
                Página {page} de {totalPages}
              </Text>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onPress={() => setPage((atual) => atual + 1)}
              >
                <Text>Próxima</Text>
              </Button>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}