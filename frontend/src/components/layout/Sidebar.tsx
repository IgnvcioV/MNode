import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Building2,
  Cpu,
  Package,
  ClipboardCheck,
  Bell,
  Wrench,
  LogOut,
  Coffee,
  Activity,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard", roles: ["admin", "tecnico"] },
  { to: "/condominios", icon: Building2, label: "Condominios", roles: ["admin", "tecnico"] },
  { to: "/maquinas", icon: Coffee, label: "Máquinas", roles: ["admin", "tecnico"] },
  { to: "/productos", icon: Package, label: "Productos", roles: ["admin"] },
  { to: "/inventario", icon: ClipboardCheck, label: "Inventario", roles: ["admin", "tecnico"] },
  { to: "/mantenimiento", icon: Wrench, label: "Mantenimiento", roles: ["admin", "tecnico"] },
  { to: "/alertas", icon: Bell, label: "Alertas", roles: ["admin", "tecnico"] },
  { to: "/iot", icon: Activity, label: "IoT", roles: ["admin"] },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r bg-card">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
          <Cpu className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-lg font-bold">VendoManager</h1>
          <p className="text-xs text-muted-foreground">Máquinas Expendedoras</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-4">
        {navItems
          .filter((item) => item.roles.includes(user?.rol || ""))
          .map((item) => {
            const isActive = location.pathname === item.to ||
              (item.to !== "/" && location.pathname.startsWith(item.to));
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </NavLink>
            );
          })}
      </nav>

      {/* User info */}
      <div className="border-t p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
            {user?.first_name?.[0]}{user?.last_name?.[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {user?.first_name} {user?.last_name}
            </p>
            <p className="text-xs text-muted-foreground capitalize">{user?.rol}</p>
          </div>
          <button
            onClick={logout}
            className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            title="Cerrar sesión"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
