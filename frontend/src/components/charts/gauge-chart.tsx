import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/components/ui/text";

type GaugeChartProps = {
  value: number;
  target?: number;
  label?: string;
  size?: number;
};

export function GaugeChart({
  value,
  target = 85,
  label,
  size = 220,
}: GaugeChartProps) {
  const percentual = Math.max(0, Math.min(100, Math.round(value)));
  const atingiuMeta = percentual >= target;

  const corAtiva = atingiuMeta ? "#C2410C" : "#d65a15";

  const strokeWidth = Math.round(size * 0.145);
  const cx = size / 2;
  const cy = size / 2;
  const r = cx - strokeWidth / 2 - 4;
  const altura = cy + 12;

  const arcPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  const arcLength = Math.PI * r;
  const strokeDashoffset = arcLength * (1 - percentual / 100);

  return (
    <View className="items-center">
      <View className="flex-row items-end justify-center">
        <View
          style={{ width: size, height: altura }}
          className="relative items-center"
        >
          <Svg width={size} height={altura}>
            <Path
              d={arcPath}
              stroke="#E4E4E7"
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeLinecap="butt"
            />
            <Path
              d={arcPath}
              stroke={corAtiva}
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeLinecap="butt"
              strokeDasharray={arcLength}
              strokeDashoffset={strokeDashoffset}
            />
          </Svg>

          <View className="absolute bottom-1 items-center">
            <Text
              style={{ color: corAtiva }}
              className="text-4xl font-black tracking-tight"
            >
              {percentual}%
            </Text>
          </View>
        </View>

        <View className="mb-2 ml-2.5">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-zinc-700">
            Meta
          </Text>
          <Text className="text-base font-black text-zinc-950">
            {target}%
          </Text>
        </View>
      </View>

      {label ? (
        <Text className="mt-3.5 text-center text-sm font-extrabold text-zinc-900">
          {label}
        </Text>
      ) : null}
    </View>
  );
}