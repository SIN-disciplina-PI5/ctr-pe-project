import { ActivityIndicator, Pressable, View } from "react-native";
import { Download } from "lucide-react-native";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatDate, formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

import type { ReportJob, ReportJobStatus } from "./relatorios.types";
import { formatBytes, REPORT_STATUS_LABEL, REPORT_TYPE_LABEL } from "./relatorios.utils";

const STATUS_STYLE: Record<
  ReportJobStatus,
  { box: string; text: string }
> = {
  queued: {
    box: "border-zinc-300 bg-zinc-100",
    text: "text-zinc-800",
  },
  running: {
    box: "border-brand/40 bg-brand/10",
    text: "text-brand",
  },
  done: {
    box: "border-emerald-700/30 bg-emerald-50",
    text: "text-emerald-800",
  },
  failed: {
    box: "border-red-600/30 bg-red-50",
    text: "text-red-700",
  },
};

function horario(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeStyle: "short" }).format(
    new Date(value),
  );
}

type Props = {
  job: ReportJob;
  downloading: boolean;
  onDownload: (job: ReportJob) => void;
};

export function RelatorioCard({ job, downloading, onDownload }: Props) {
  const titulo = job.report?.title ?? job.request.split("\n")[0] ?? "Relatório";
  const statusStyle = STATUS_STYLE[job.status];

  return (
    <Card
      className="mb-3 gap-3 rounded-none border border-zinc-300 bg-white py-4"
      testID={`relatorio-${job.id}`}
    >
      <CardHeader className="flex-row items-start justify-between gap-3 px-5">
        <View className="min-w-0 flex-1">
          <CardTitle
            className="text-base font-black text-zinc-950"
            numberOfLines={2}
          >
            {titulo}
          </CardTitle>
          <Text className="mt-1 text-sm font-medium text-zinc-600">
            Solicitado em {formatDateTime(job.createdAt)}
            {job.report ? ` · ${REPORT_TYPE_LABEL[job.report.type]}` : ""}
          </Text>
        </View>

        <View
          className={cn(
            "shrink-0 rounded-none border px-3 py-1",
            statusStyle.box,
          )}
        >
          <Text
            className={cn(
              "text-xs font-extrabold uppercase tracking-wider",
              statusStyle.text,
            )}
          >
            {REPORT_STATUS_LABEL[job.status]}
          </Text>
        </View>
      </CardHeader>

      <CardContent className="gap-2.5 px-5">
        <Text className="text-sm font-semibold text-zinc-800" numberOfLines={3}>
          {job.request}
        </Text>

        {job.status === "running" ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator size="small" color="#d65a15" />
            <Text className="text-sm font-medium text-zinc-600">
              Gerando o relatório. Isso pode levar alguns minutos.
            </Text>
          </View>
        ) : null}

        {job.status === "queued" ? (
          <Text className="text-sm font-medium text-zinc-600">
            {job.nextAttemptAt
              ? `A tentativa anterior falhou. Nova tentativa às ${horario(job.nextAttemptAt)} (${job.attempts + 1} de ${job.maxAttempts}).`
              : "Aguardando processamento."}
          </Text>
        ) : null}

        {job.status === "failed" ? (
          <Text className="text-sm font-bold text-red-700">
            {job.error?.message ?? "Não foi possível gerar o relatório."} Solicite
            novamente se precisar.
          </Text>
        ) : null}

        {job.status === "done" && job.expired ? (
          <Text className="text-sm font-medium text-zinc-600">
            Este relatório expirou após 30 dias. Solicite novamente se precisar.
          </Text>
        ) : null}

        {job.status === "done" && job.downloadUrl ? (
          <View className="flex-row flex-wrap items-center justify-between gap-2 pt-1">
            <Text className="text-sm font-medium text-zinc-600">
              {job.report
                ? `PDF de ${formatBytes(job.report.sizeBytes)} · disponível até ${formatDate(job.report.expiresAt)}`
                : "PDF disponível"}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Baixar PDF de ${titulo}`}
              disabled={downloading}
              onPress={() => onDownload(job)}
              className={cn(
                "flex-row items-center gap-2 rounded-none border px-4 py-2",
                downloading
                  ? "border-zinc-300 bg-zinc-200"
                  : "border-brand bg-brand hover:opacity-95 active:opacity-90",
              )}
            >
              <Icon
                as={Download}
                size={15}
                className={downloading ? "text-zinc-500" : "text-white"}
              />
              <Text
                className={cn(
                  "text-xs font-extrabold uppercase tracking-wider",
                  downloading ? "text-zinc-500" : "text-white",
                )}
              >
                {downloading ? "Baixando..." : "Baixar PDF"}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </CardContent>
    </Card>
  );
}