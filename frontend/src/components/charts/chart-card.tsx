import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChartCardProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
};

export function ChartCard({
  title,
  subtitle,
  children,
  className,
}: ChartCardProps) {
  return (
    <View
      className={cn(
        "rounded-none border border-zinc-300 bg-white p-5",
        className,
      )}
    >
      <View className="mb-3.5">
        <Text className="text-base font-extrabold uppercase tracking-wider text-zinc-950">
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-1 text-sm font-medium text-zinc-600">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}