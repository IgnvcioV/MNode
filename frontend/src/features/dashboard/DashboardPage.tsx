import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import type {
  DashboardResumen, Alerta, VentaDiaria, TopProducto,
  StockCategoria, DistribucionAlertas, ActividadReciente,
} from "@/types";
import {
  Coffee, AlertTriangle, Wrench, BarChart3,
  TrendingDown, Activity, Bell, ArrowRight, Package,
  DollarSign, ShoppingCart, Clock,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, Legend,
} from "recharts";

const COLORS = ["#10b981", "#f59e0b", "#ef4444", "#6366f1", "#ec4899", "#8b5cf6", "#14b8a6"];

function formatFecha(f: string) {
  return new Date(f).toLocaleDateString("es-CL", { day: "2-digit", month: "short" });
}

export function DashboardPage() {
  const [resumen, setResumen] = useState<DashboardResumen | null>(null);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [ventas, setVentas] = useState<VentaDiaria[]>([]);
  const [topProductos, setTopProductos] = useState<TopProducto[]>([]);
  const [stockCategorias, setStockCategorias] = useState<StockCategoria[]>([]);
  const [distAlertas, setDistAlertas] = useState<DistribucionAlertas[]>([]);
  const [actividad, setActividad] = useState<ActividadReciente[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/v2/dashboard/resumen/"),
      api.get("/v2/dashboard/alertas-recientes/?limite=5"),
      api.get("/v2/dashboard/ventas-por-dia/?dias=30"),
      api.get("/v2/dashboard/top-productos/?limite=8"),
      api.get("/v2/dashboard/stock-por-categoria/"),
      api.get("/v2/dashboard/distribucion-alertas/"),
      api.get("/v2/dashboard/actividad-reciente/?limite=10"),
    ]).then(([r, a, v, tp, sc, da, act]) => {
      setResumen(r.data);
      setAlertas(a.data);
      setVentas(v.data);
      setTopProductos(tp.data);
      setStockCategorias(sc.data);
      setDistAlertas(da.data);
      setActividad(act.data);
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
    { label: "Máquinas Activas", value: resumen?.maquinas_activas ?? 0, total: resumen?.total_maquinas ?? 0, icon: Coffee, color: "text-emerald-600 bg-emerald-100" },
    { label: "En Mantenimiento", value: resumen?.maquinas_en_mantenimiento ?? 0, icon: Wrench, color: "text-amber-600 bg-amber-100" },
    { label: "Stock Bajo", value: resumen?.maquinas_stock_bajo ?? 0, icon: TrendingDown, color: "text-red-600 bg-red-100" },
    { label: "Alertas Activas", value: resumen?.alertas_activas ?? 0, icon: AlertTriangle, color: resumen?.alertas_criticas ? "text-red-600 bg-red-100" : "text-amber-600 bg-amber-100" },
  ];

  const totalVentas = ventas.reduce((s, v) => s + v.ventas, 0);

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

      {/* KPI Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className={`rounded-lg p-2 ${stat.color}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
                {"total" in stat && (
                  <span className="text-xs text-muted-foreground">de {stat.total}</span>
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

      {/* Secondary KPIs */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 p-2"><ShoppingCart className="h-5 w-5 text-blue-600" /></div>
              <div>
                <p className="text-2xl font-bold">{totalVentas}</p>
                <p className="text-sm text-muted-foreground">Ventas (30 días)</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-purple-100 p-2"><DollarSign className="h-5 w-5 text-purple-600" /></div>
              <div>
                <p className="text-2xl font-bold">{resumen?.maquinas_con_iot ?? 0}</p>
                <p className="text-sm text-muted-foreground">Máquinas IoT</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-orange-100 p-2"><Clock className="h-5 w-5 text-orange-600" /></div>
              <div>
                <p className="text-2xl font-bold">{resumen?.mantenimientos_pendientes ?? 0}</p>
                <p className="text-sm text-muted-foreground">Mantenimientos Pendientes</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1: Ventas + Stock */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Ventas chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4" />
              Ventas - Últimos 30 días
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ventas}>
                  <defs>
                    <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="fecha" tickFormatter={formatFecha} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    labelFormatter={(f) => new Date(f).toLocaleDateString("es-CL")}
                    formatter={(v: number) => [v, "Ventas"]}
                  />
                  <Area type="monotone" dataKey="ventas" stroke="#10b981" fill="url(#colorVentas)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Stock por categoría chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-4 w-4" />
              Stock por Categoría
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {stockCategorias.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stockCategorias} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="categoria" type="category" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v: number, name: string) => [
                        name === "porcentaje" ? `${v}%` : v,
                        name === "porcentaje" ? "% Llenado" : name === "stock_actual" ? "Stock Actual" : "Capacidad",
                      ]}
                    />
                    <Bar dataKey="stock_actual" fill="#10b981" radius={[0, 4, 4, 0]} name="stock_actual" />
                    <Bar dataKey="capacidad_total" fill="#e5e7eb" radius={[0, 4, 4, 0]} name="capacidad_total" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sin datos de inventario disponibles
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2: Top Productos + Distribución Alertas */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Productos */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingDown className="h-4 w-4" />
              Productos Más Vendidos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {topProductos.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProductos}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="nombre" tick={{ fontSize: 10 }} interval={0} angle={-30} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => [v, "Unidades"]} />
                    <Bar dataKey="unidades_vendidas" radius={[4, 4, 0, 0]}>
                      {topProductos.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sin datos de ventas aún
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Distribución Alertas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4" />
              Distribución de Alertas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {distAlertas.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distAlertas}
                      dataKey="cantidad"
                      nameKey="tipo"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ tipo, cantidad }) => `${tipo.replace(/_/g, " ")} (${cantidad})`}
                    >
                      {distAlertas.map((d, i) => (
                        <Cell key={i} fill={
                          d.severidad === "critical" ? "#ef4444" :
                          d.severidad === "warning" ? "#f59e0b" : "#10b981"
                        } />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No hay alertas activas
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Links + Alertas + Actividad */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick Links */}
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
              { to: "/productos", label: "Productos", icon: Package },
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

        {/* Alertas Recientes */}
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

        {/* Actividad Reciente */}
        <Card>
          <CardHeader>
            <CardTitle>Actividad Reciente</CardTitle>
          </CardHeader>
          <CardContent>
            {actividad.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin actividad reciente</p>
            ) : (
              <div className="space-y-2">
                {actividad.slice(0, 8).map((act) => (
                  <div key={`${act.tipo}-${act.id}`} className="flex items-start gap-3 rounded-lg border p-3">
                    <div className={`mt-0.5 rounded-full p-1 ${
                      act.tipo === "venta"
                        ? "bg-emerald-100 text-emerald-600"
                        : act.severidad === "critical"
                        ? "bg-red-100 text-red-600"
                        : "bg-amber-100 text-amber-600"
                    }`}>
                      {act.tipo === "venta" ? <ShoppingCart className="h-3 w-3" /> : <Bell className="h-3 w-3" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{act.titulo}</p>
                      <p className="text-xs text-muted-foreground">
                        {act.maquina} · {new Date(act.fecha).toLocaleString("es-CL", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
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
