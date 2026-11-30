import { useEffect, useMemo } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
    type Option,
} from "@/components/ui/select";
import { Text } from "@/components/ui/text";
import { useEmpresas } from "@/features/empresas/empresas.hooks";
import { useAuthStore } from "@/store/auth-store";
import { useEmpresaStore } from "@/store/empresa-store";

const ALL_VALUE = "__ALL__";

type EmpresaCompactSelectProps = {
    variant?: "default" | "sidebar";
};

export function EmpresaCompactSelect({ variant = "default" }: EmpresaCompactSelectProps) {
    const naSidebar = variant === "sidebar";
    const insets = useSafeAreaInsets();
    const user = useAuthStore((state) => state.user);
    const { empresaId, setEmpresaId } = useEmpresaStore();
    const { data: empresas, isLoading } = useEmpresas({ ativa: true });
    const isAdminGlobal = user?.perfil === "ADMIN" && user.empresaId === null;

    useEffect(() => {
        const userEmpresaId = user?.empresaId?.trim();
        if (userEmpresaId && empresaId !== userEmpresaId) {
            setEmpresaId(userEmpresaId);
        }
    }, [empresaId, setEmpresaId, user?.empresaId]);

    const contentInsets = {
        top: insets.top,
        bottom: Platform.select({ ios: insets.bottom, android: insets.bottom + 24 }) ?? 24,
        left: 12,
        right: 12,
    };

    const options = useMemo(
        () => [
            ...(isAdminGlobal ? [{ value: ALL_VALUE, label: "Sem filtro" }] : []),
            ...(empresas ?? []).map((empresa) => ({
                value: empresa.id,
                label: empresa.nome,
            })),
        ],
        [empresas, isAdminGlobal],
    );

    const selectedOption: Option = useMemo(() => {
        if (!empresaId) {
            return options[0];
        }

        return options.find((option) => option.value === empresaId);
    }, [empresaId, options]);

    if (isLoading) {
        return (
            <View className="h-9 w-full max-w-[220px] items-center justify-center">
                <ActivityIndicator size="small" />
            </View>
        );
    }

    return (
        <Select
            value={selectedOption}
            onValueChange={(option) =>
                setEmpresaId(option?.value === ALL_VALUE ? null : option?.value ?? null)
            }
        >
            <SelectTrigger
                className={
                    naSidebar
                        ? "h-11 w-full max-w-full rounded-xl border-white/10 bg-white/5 dark:bg-white/5"
                        : "h-9 w-full max-w-[220px]"
                }
            >
                {naSidebar ? (
                    <Text
                        className="flex-1 text-sm text-zinc-100"
                        numberOfLines={1}
                    >
                        {selectedOption?.label ?? "Empresa"}
                    </Text>
                ) : (
                    <SelectValue className="flex-1" placeholder="Empresa" />
                )}
            </SelectTrigger>
            <SelectContent insets={contentInsets}>
                <SelectGroup>
                    <SelectLabel>Empresa</SelectLabel>
                    {options.map((option) => (
                        <SelectItem key={option.value} label={option.label} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
