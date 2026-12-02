import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { STATUS_OS_LABEL } from "@/constants/status";
import type { StatusOS } from "@/types/ordem-servico";

type Props = {
  status: StatusOS;
};

export function StatusBadge({ status }: Props) {
  const chave = String(status).toUpperCase();
  const isEmExecucao =
    chave === "EM_EXECUCAO" ||
    chave === "EM EXECUCAO" ||
    chave === "EM EXECUÇÃO";
  const isAberta = chave === "ABERTA";

  const backgroundColor = isEmExecucao
    ? "#DCFCE7"
    : isAberta
      ? "#DBEAFE"
      : "#F4F4F5";

  const borderColor = isEmExecucao
    ? "#86EFAC"
    : isAberta
      ? "#93C5FD"
      : "#D4D4D8";

  const textColor = isEmExecucao
    ? "#14532D"
    : isAberta
      ? "#1E3A8A"
      : "#27272A";

  return (
    <View
      style={{ backgroundColor, borderColor }}
      className="self-start rounded-none border px-2.5 py-1"
    >
      <Text
        style={{ color: textColor }}
        className="rounded-none text-xs font-extrabold uppercase tracking-wider"
      >
        {STATUS_OS_LABEL[status] ?? chave}
      </Text>
    </View>
  );
}