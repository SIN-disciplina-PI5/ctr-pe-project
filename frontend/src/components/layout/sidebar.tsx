import { Pressable, ScrollView, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  CirclePause,
  ClipboardList,
  FileDown,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPinned,
  MessageSquareText,
  Package,
  TrendingUp,
  Users,
} from "lucide-react-native";

import { Logo } from "@/components/brand/logo";
import { EmpresaCompactSelect } from "@/components/domain/empresa-compact-select";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { hasPermission, type AppPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: AppPermission;
};

type NavGroup = {
  titulo: string;
  itens: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    titulo: "Visão geral",
    itens: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboardRead" },
      { href: "/indicadores", label: "Indicadores", icon: BarChart3, permission: "dashboardRead" },
      { href: "/desempenho", label: "Desempenho", icon: TrendingUp, permission: "costsRead" },
      { href: "/assistente", label: "Assistente", icon: MessageSquareText, permission: "assistantUse" },
      { href: "/relatorios", label: "Relatórios", icon: FileDown, permission: "reportsUse" },
    ],
  },
  {
    titulo: "Operação",
    itens: [
      { href: "/ordens-servico", label: "Ordens de serviço", icon: ClipboardList, permission: "maintenanceRead" },
      { href: "/ativos", label: "Ativos", icon: Boxes, permission: "maintenanceRead" },
      { href: "/paradas", label: "Paradas", icon: CirclePause, permission: "maintenanceRead" },
      { href: "/materiais", label: "Materiais", icon: Package, permission: "maintenanceRead" },
      { href: "/alertas", label: "Alertas", icon: Bell, permission: "maintenanceRead" },
    ],
  },
  {
    titulo: "Gestão",
    itens: [
      { href: "/auditoria", label: "Auditoria", icon: FileText, permission: "auditRead" },
      { href: "/cadastros/empresas", label: "Empresas", icon: Building2, permission: "companiesRead" },
      { href: "/cadastros/localizacoes", label: "Localizações", icon: MapPinned, permission: "locationsRead" },
      { href: "/cadastros/usuarios", label: "Usuários", icon: Users, permission: "usersRead" },
    ],
  },
];

function ativo(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function iniciais(nome?: string) {
  if (!nome) return "U";
  const partes = nome.trim().split(/\s+/);
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

type SidebarProps = {
  pathname: string;
  nomeUsuario?: string;
  perfilUsuario?: Parameters<typeof hasPermission>[0];
  onNavigate: (href: string) => void;
  onLogout: () => void;
};

export function Sidebar({
  pathname,
  nomeUsuario,
  perfilUsuario,
  onNavigate,
  onLogout,
}: SidebarProps) {
  return (
    <View className="flex-1 rounded-none border-r border-zinc-700 border-t-[3px] border-t-brand bg-[#27272A]">
      <View className="min-h-[84px] flex-row items-center justify-between gap-3 border-b border-zinc-700 px-5 py-4">
        <View className="flex-1">
          <Logo claro showName size={34} />
        </View>
        <Pressable
          onPress={() => onNavigate("/alertas/me")}
          accessibilityLabel="Meus alertas"
          className="h-10 w-10 shrink-0 items-center justify-center rounded-none border border-zinc-600 bg-[#1D1D21] hover:border-brand hover:bg-zinc-900 active:border-brand active:bg-zinc-900"
        >
          <Icon as={Bell} size={18} className="text-white" />
        </Pressable>
      </View>

      <View className="border-b border-zinc-700 px-4 py-3.5">
        <Text className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wider text-zinc-200">
          Unidade / Empresa
        </Text>
        <EmpresaCompactSelect variant="sidebar" />
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-3 py-4">
        {NAV_GROUPS.map((grupo) => {
          const itens = grupo.itens.filter((item) =>
            hasPermission(perfilUsuario, item.permission),
          );
          if (itens.length === 0) return null;

          return (
            <View key={grupo.titulo} className="gap-1.5">
              <Text className="mb-0.5 px-1 text-xs font-bold uppercase tracking-wider text-zinc-200">
                {grupo.titulo}
              </Text>
              {itens.map((item) => {
                const selecionado = ativo(pathname, item.href);
                return (
                  <Pressable
                    key={item.href}
                    onPress={() => onNavigate(item.href)}
                    className={cn(
                      "flex-row items-center gap-3.5 rounded-none border px-3.5 py-3",
                      selecionado
                        ? "border-brand bg-brand"
                        : "border-zinc-700 bg-[#1D1D21] hover:border-brand hover:bg-zinc-900 active:border-brand active:bg-zinc-900",
                    )}
                  >
                    <Icon
                      as={item.icon}
                      size={20}
                      className="text-white"
                    />
                    <Text
                      className={cn(
                        "text-base text-white",
                        selecionado ? "font-bold" : "font-semibold",
                      )}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </ScrollView>

      <View className="m-3 flex-row items-center gap-3 rounded-none border border-zinc-700 bg-[#1D1D21] p-3.5">
        <Pressable
          onPress={() => onNavigate("/perfil")}
          className="flex-1 flex-row items-center gap-3"
        >
          <View className="h-10 w-10 items-center justify-center rounded-none bg-brand">
            <Text className="text-sm font-bold text-white">
              {iniciais(nomeUsuario)}
            </Text>
          </View>
          <View className="flex-1">
            <Text numberOfLines={1} className="text-base font-bold text-white">
              {nomeUsuario ?? "Usuário"}
            </Text>
            <Text
              numberOfLines={1}
              className="text-xs font-semibold uppercase tracking-wider text-zinc-300"
            >
              {perfilUsuario ?? "Sem perfil"}
            </Text>
          </View>
        </Pressable>
        <Pressable
          onPress={onLogout}
          className="h-10 w-10 items-center justify-center rounded-none border border-zinc-700 bg-[#27272A] hover:border-brand hover:bg-zinc-900"
        >
          <Icon as={LogOut} size={18} className="text-white" />
        </Pressable>
      </View>
    </View>
  );
}