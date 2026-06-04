import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import type { DashboardResumen, Alerta } from "@/types";
import {
  Coffee, AlertTriangle, Wrench, BarChart3,
  TrendingDown, Activity, Bell, ArrowRight,
} from "lucide-react";

export function DashboardPage() {
  const [resumen, setResumen] = useState<DashboardResumen | null>(null);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/v2/dashboard/resumen/"),
      api.get("/v2/dashboard/alertas-recientes/?limite=5"),
    ]).then(([res, alert]) => {
      setResumen(res.data);
      setAlertas(alert.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  const stats = [
    {
      label: "Máquinas Activas",
      value: resumen?.maquinas_activas ?? 0,
      total: resumen?.total_maquinas ?? 0,
      icon: Coffee,
      color: "text-emerald-600 bg-emerald-100",
    },
    {
      label: "En Mantenimiento",
      value: resumen?.maquinas_en_mantenimiento ?? 0,
      icon: Wrench,
      color: "text-amber-600 bg-amber-100",
    },
    {
      label: "Stock Bajo",
      value: resumen?.maquinas_stock_bajo ?? 0,
      icon: TrendingDown,
      color: "text-red-600 bg-red-100",
    },
    {
      label: "Alertas Activas",
      value: resumen?.alertas_activas ?? 0,
      icon: AlertTriangle,
      color: resumen?.alertas_criticas ? "text-red-600 bg-red-100" : "text-amber-600 bg-amber-100",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Resumen general del sistema de máquinas expendedoras
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity className="h-4 w-4" />
          <span>Stock promedio: {resumen?.stock_promedio}%</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className={`rounded-lg p-2 ${stat.color}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
                {"total" in stat && (
                  <span className="text-xs text-muted-foreground">
                    de {stat.total}
                  </span>
                )}
              </div>
              <div className="mt-3">
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Links + Alertas */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Acceso Rápido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { to: "/maquinas", label: "Ver máquinas", icon: Coffee },
              { to: "/mantenimiento", label: "Mantenimiento programado", icon: Wrench },
              { to: "/inventario", label: "Reabastecer inventario", icon: BarChart3 },
              { to: "/alertas", label: "Alertas activas", icon: Bell },
            ].map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-accent"
              >
                <div className="flex items-center gap-3">
                  <link.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{link.label}</span>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Alertas Recientes</span>
              <Badge variant={resumen?.alertas_criticas ? "danger" : "warning"}>
                {alertas.length} activas
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {alertas.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay alertas activas</p>
            ) : (
              <div className="space-y-2">
                {alertas.map((a) => (
                  <div key={a.id} className="flex items-start gap-3 rounded-lg border p-3">
                    <AlertTriangle className={`mt-0.5 h-4 w-4 ${
                      a.severidad === "critical" ? "text-red-500" : "text-amber-500"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.titulo}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.maquina_info} · {new Date(a.created_at).toLocaleDateString("es-CL")}
                      </p>
                    </div>
                    <Badge variant={a.severidad === "critical" ? "danger" : "warning"}>
                      {a.severidad}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
