import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import api from "@/lib/api";
import type { Mantenimiento, MantenimientoResumen } from "@/types";import { Wrench, CalendarDays, ListTodo, AlertTriangle,
  Clock, CheckCircle2, Plus, Search, Filter,
} from "lucide-react";

type Tab = "todas" | "pendientes" | "en_progreso" | "completadas";

const tabs: { id: Tab; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "pendientes", label: "Pendientes" },
  { id: "en_progreso", label: "En Progreso" },
  { id: "completadas", label: "Completadas" },
];

const prioridadColor: Record<string, "danger" | "warning" | "info"> = {
  alta: "danger",
  media: "warning",
  baja: "info",
};

export function MantenimientoPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Mantenimiento[]>([]);
  const [resumen, setResumen] = useState<MantenimientoResumen | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("todas");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/mantenimientos/"),
      api.get("/mantenimientos/resumen/"),
    ]).then(([mantos, res]) => {
      setItems(mantos.data.results ?? mantos.data);
      setResumen(res.data);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((m) => {
    const matchesSearch = m.titulo.toLowerCase().includes(filter.toLowerCase()) ||
      m.maquina_info.toLowerCase().includes(filter.toLowerCase());
    const matchesTab =
      activeTab === "todas" ? true :
      activeTab === "pendientes" ? m.estado === "programado" :
      activeTab === "en_progreso" ? m.estado === "en_progreso" :
      m.estado === "completado";
    return matchesSearch && matchesTab;
  });

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mantenimiento</h1>
          <p className="text-sm text-muted-foreground">
            {items.length} registros · {resumen?.pendientes ?? 0} pendientes
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => navigate("/mantenimiento/nuevo")}>
            <Plus className="h-4 w-4" />
            Nueva orden
          </Button>
          <Button variant="outline" onClick={() => navigate("/mantenimiento/calendario")}>
            <CalendarDays className="h-4 w-4" />
            Calendario
          </Button>
        </div>
      </div>

      {/* Resumen cards */}
      {resumen && (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.pendientes}</p>
                <p className="text-xs text-muted-foreground">Pendientes</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="p-4 flex items-center gap-3">
              <Wrench className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.en_progreso}</p>
                <p className="text-xs text-muted-foreground">En Progreso</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-emerald-500">
            <CardContent className="p-4 flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.completados_mes}</p>
                <p className="text-xs text-muted-foreground">Completados (mes)</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.atrasados}</p>
                <p className="text-xs text-muted-foreground">Atrasados</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4 flex items-center gap-3">
              <CalendarDays className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.proximos_7_dias}</p>
                <p className="text-xs text-muted-foreground">Próximos 7 días</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-accent"
            }`}
          >
            {tab.label}
          </button>
        ))}
        <div className="ml-auto relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filter} onChange={(e) => setFilter(e.target.value)}
            placeholder="Buscar..."
            className="w-64 rounded-lg border bg-background py-2 pl-10 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Máquina</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Prioridad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Asignado a</TableHead>
                <TableHead>Programado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((m) => (
                <TableRow key={m.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/mantenimiento/${m.id}`)} >
                  <TableCell className="font-mono text-sm">{m.maquina_info}</TableCell>
                  <TableCell className="font-medium">{m.titulo}</TableCell>
                  <TableCell>{m.tipo_display}</TableCell>
                  <TableCell>
                    <Badge variant={prioridadColor[m.prioridad] || "info"}>
                      {m.prioridad_display}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      m.estado === "completado" ? "success" :
                      m.estado === "en_progreso" ? "warning" :
                      m.estado === "programado" ? "info" : "outline"
                    }>
                      {m.estado_display}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {m.asignado_a_nombre || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(m.fecha_programada).toLocaleDateString("es-CL")}
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    No hay mantenimientos registrados
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
