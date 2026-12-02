import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, View } from "react-native";

import { ControlledInput } from "@/components/forms/form-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { notify } from "@/store/toast-store";

import { useSolicitarRelatorio } from "./relatorios.hooks";
import { reportFormSchema, type ReportFormInput } from "./relatorios.schemas";
import type { ReportType } from "./relatorios.types";
import {
  apiErrorMessage,
  buildCreateReportInput,
  newIdempotencyKey,
  PERIOD_PRESET_LABEL,
  REPORT_TYPE_LABEL,
  type PeriodPreset,
} from "./relatorios.utils";

const TIPOS: Array<ReportType | "custom"> = [
  "monthly_maintenance",
  "asset_costs",
  "availability",
  "custom",
];
const TIPO_LABELS: Record<ReportType | "custom", string> = {
  ...REPORT_TYPE_LABEL,
  custom: "Personalizado",
};
const PERIODOS: PeriodPreset[] = [
  "last_month",
  "current_month",
  "last_90_days",
  "none",
  "custom",
];

const DEFAULT_VALUES: ReportFormInput = {
  tipo: "monthly_maintenance",
  periodo: "last_month",
  inicio: "",
  fim: "",
  pedido: "",
};

function RetoOpcoesField<T extends string>({
  control,
  name,
  label,
  options,
  labels,
}: {
  control: ReturnType<typeof useForm<ReportFormInput>>["control"];
  name: "tipo" | "periodo";
  label: string;
  options: T[];
  labels: Record<T, string>;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange } }) => (
        <View className="gap-2">
          <Text className="text-sm font-bold uppercase tracking-wide text-zinc-900">
            {label}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {options.map((option) => {
              const selecionado = value === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selecionado }}
                  onPress={() => onChange(option)}
                  className={cn(
                    "rounded-none border px-4 py-2",
                    selecionado
                      ? "border-brand bg-brand"
                      : "border-zinc-300 bg-zinc-50 hover:bg-zinc-100",
                  )}
                >
                  <Text
                    className={cn(
                      "text-xs font-bold uppercase tracking-wider",
                      selecionado ? "text-white" : "text-zinc-800",
                    )}
                  >
                    {labels[option]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    />
  );
}

export function RelatorioForm() {
  const solicitar = useSolicitarRelatorio();
  // Repetir o mesmo pedido (ex.: após erro de rede) reaproveita a chave, e o
  // backend devolve o mesmo job em vez de criar outro.
  const lastAttempt = useRef<{ payload: string; key: string } | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ReportFormInput>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const tipo = watch("tipo");
  const periodo = watch("periodo");

  function onSubmit(values: ReportFormInput) {
    const input = buildCreateReportInput(values);
    const payload = JSON.stringify(input);
    if (lastAttempt.current?.payload !== payload) {
      lastAttempt.current = { payload, key: newIdempotencyKey() };
    }

    solicitar.mutate(
      { input, idempotencyKey: lastAttempt.current.key },
      {
        onSuccess: () => {
          lastAttempt.current = null;
          reset(DEFAULT_VALUES);
          notify.success(
            "Relatório solicitado",
            "Acompanhe o andamento na lista abaixo.",
          );
        },
        onError: (error) => {
          notify.error(
            "Erro ao solicitar relatório",
            apiErrorMessage(error, "Não foi possível solicitar o relatório."),
          );
        },
      },
    );
  }

  return (
    <Card className="gap-5 rounded-none border border-zinc-300 bg-white py-5">
      <CardHeader className="px-6">
        <CardTitle className="text-lg font-bold uppercase tracking-wide text-zinc-950">
          Novo relatório
        </CardTitle>
        <Text className="mt-1 text-sm font-normal text-zinc-700">
          O relatório é gerado em segundo plano com os dados da sua empresa. Você
          pode sair desta tela e voltar depois.
        </Text>
      </CardHeader>

      <CardContent className="gap-5 px-6">
        <RetoOpcoesField
          control={control}
          name="tipo"
          label="Tipo de relatório"
          options={TIPOS}
          labels={TIPO_LABELS}
        />

        <RetoOpcoesField
          control={control}
          name="periodo"
          label="Período"
          options={PERIODOS}
          labels={PERIOD_PRESET_LABEL}
        />

        {periodo === "custom" ? (
          <View className="flex-row flex-wrap gap-3">
            <View className="min-w-[160px] flex-1">
              <ControlledInput
                control={control}
                name="inicio"
                label="Data inicial"
                placeholder="dd/mm/aaaa"
                error={errors.inicio?.message}
              />
            </View>
            <View className="min-w-[160px] flex-1">
              <ControlledInput
                control={control}
                name="fim"
                label="Data final"
                placeholder="dd/mm/aaaa"
                error={errors.fim?.message}
              />
            </View>
          </View>
        ) : null}

        <ControlledInput
          control={control}
          name="pedido"
          label={
            tipo === "custom" ? "Descreva o relatório *" : "Detalhes (opcional)"
          }
          placeholder={
            tipo === "custom"
              ? "Ex.: ordens de serviço atrasadas por ativo crítico"
              : "Ex.: destaque os ativos com mais paradas"
          }
          multiline
          error={errors.pedido?.message}
        />

        <View className="items-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Solicitar relatório"
            disabled={solicitar.isPending}
            onPress={handleSubmit(onSubmit)}
            className={cn(
              "rounded-none border px-5 py-3",
              solicitar.isPending
                ? "border-zinc-300 bg-zinc-200"
                : "border-brand bg-brand hover:opacity-95 active:opacity-90",
            )}
          >
            <Text
              className={cn(
                "text-xs font-bold uppercase tracking-wider",
                solicitar.isPending ? "text-zinc-500" : "text-white",
              )}
            >
              {solicitar.isPending ? "Solicitando..." : "Solicitar relatório"}
            </Text>
          </Pressable>
        </View>
      </CardContent>
    </Card>
  );
}