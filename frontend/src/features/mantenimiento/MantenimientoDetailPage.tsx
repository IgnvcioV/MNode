import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import api from "@/lib/api";
import type { Mantenimiento, NotaMantenimiento, PiezaMantenimiento } from "@/types";
import {
  ArrowLeft, Wrench, Clock, User, DollarSign,
  CheckCircle2, Play, XCircle, Camera, FileText,
  MessageSquare, AlertTriangle, Upload, Image,
} from "lucide-react";
import { toast } from "sonner";

type ActiveTab = "detalle" | "completar" | "notas" | "piezas";

export function MantenimientoDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [manto, setManto] = useState<Mantenimiento | null>(null);
  const [notas, setNotas] = useState<NotaMantenimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("detalle");
  const [asignacion, setAsignacion] = useState("");
  const [tecnicos, setTecnicos] = useState<{id:number; first_name:string; last_name:string; username:string; rol:string}[]>([]);

  // Formulario de completar
  const [completarForm, setCompletarForm] = useState({
    resultado: "exitoso" as string,
    notas_resolucion: "",
    costo_repuestos: "0",
    costo_mano_obra: "0",
  });

  // Imágenes
  const [imagenes, setImagenes] = useState<{id:number; imagen:string; descripcion:string|null}[]>([]);
  const [subiendoImagen, setSubiendoImagen] = useState(false);

  // Nueva pieza
  const [newPieza, setNewPieza] = useState({ nombre: "", cantidad: 1, costo_unitario: "0" });
  const [piezas, setPiezas] = useState<PiezaMantenimiento[]>([]);

  useEffect(() => {
    loadData();
    // Cargar técnicos disponibles
    api.get("/auth/users/?limit=100").then(res => {
      const users = res.data.results ?? res.data;
      setTecnicos(users.filter((u: {rol: string}) => u.rol === "tecnico"));
    }).catch(() => {});
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    try {
      const [mantoRes, piezasRes, notasRes, imgRes] = await Promise.all([
        api.get(`/mantenimientos/${id}/`),
        api.get(`/mantenimientos/${id}/piezas/`),
        api.get(`/mantenimientos/${id}/notas/`),
        api.get(`/mantenimientos/${id}/imagenes/`).catch(() => ({data: []})),
      ]);
      setManto(mantoRes.data);
      setPiezas(piezasRes.data);
      setNotas(notasRes.data);
      setImagenes(imgRes.data);
      setCompletarForm(f => ({
        ...f,
        costo_repuestos: mantoRes.data.costo_repuestos || "0",
        costo_mano_obra: mantoRes.data.costo_mano_obra || "0",
      }));
    } catch {
      toast.error("Error al cargar mantenimiento");
    } finally {
      setLoading(false);
    }
  };

  const handleIniciar = async () => {
    try {
      const { data } = await api.patch(`/mantenimientos/${id}/iniciar/`);
      setManto(data);
      toast.success("Mantenimiento iniciado");
      loadData();
    } catch {
      toast.error("Error al iniciar mantenimiento");
    }
  };

  const handleCompletar = async () => {
    try {
      const { data } = await api.patch(`/mantenimientos/${id}/completar/`, completarForm);
      setManto(data);
      toast.success("Mantenimiento completado");
      loadData();
    } catch {
      toast.error("Error al completar mantenimiento");
    }
  };

  const handleCancelar = async () => {
    if (!confirm("¿Cancelar este mantenimiento?")) return;
    try {
      await api.patch(`/mantenimientos/${id}/cancelar/`, { motivo: "Cancelado por el usuario" });
      toast.success("Mantenimiento cancelado");
      loadData();
    } catch {
      toast.error("Error al cancelar mantenimiento");
    }
  };

  const handleAsignar = async () => {
    if (!asignacion) return;
    try {
      await api.post(`/mantenimientos/${id}/asignar/`, { tecnico_id: parseInt(asignacion) });
      toast.success("Técnico asignado");
      loadData();
    } catch {
      toast.error("Error al asignar técnico");
    }
  };

  const handleSubirImagen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendoImagen(true);
    try {
      const formData = new FormData();
      formData.append("imagen", file);
      formData.append("descripcion", file.name);
      const { data } = await api.post(`/mantenimientos/${id}/imagenes/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImagenes([...imagenes, data]);
      toast.success("Foto subida");
    } catch {
      toast.error("Error al subir foto");
    } finally {
      setSubiendoImagen(false);
    }
  };

  const handleAddPieza = async () => {
    try {
      await api.post(`/mantenimientos/${id}/piezas/`, newPieza);
      setNewPieza({ nombre: "", cantidad: 1, costo_unitario: "0" });
      toast.success("Pieza agregada");
      const { data } = await api.get(`/mantenimientos/${id}/piezas/`);
      setPiezas(data);
    } catch {
      toast.error("Error al agregar pieza");
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (!manto) {
    return <div className="py-8 text-center text-muted-foreground">Mantenimiento no encontrado</div>;
  }

  const canStart = manto.estado === "programado";
  const canComplete = manto.estado === "en_progreso";
  const canCancel = manto.estado === "programado" || manto.estado === "en_progreso";

  const tabs: { id: ActiveTab; label: string }[] = [
    { id: "detalle", label: "Detalle" },
    { id: "notas", label: "Timeline" },
    { id: "piezas", label: "Piezas" },
    ...(canComplete ? [{ id: "completar" as const, label: "Completar" }] : []),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/mantenimiento")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <Wrench className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{manto.titulo}</h1>
            <p className="text-sm text-muted-foreground">
              {manto.tipo_display} · {manto.maquina_info}
              {manto.condominio ? ` · ${manto.condominio}` : ""}
            </p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {manto.estado === "programado" && new Date(manto.fecha_programada) < new Date() && (
            <Badge variant="danger">Atrasado</Badge>
          )}
          <Badge variant={
            manto.prioridad === "alta" ? "danger" :
            manto.prioridad === "media" ? "warning" : "info"
          }>
            {manto.prioridad_display}
          </Badge>
          <Badge variant={
            manto.estado === "completado" ? "success" :
            manto.estado === "en_progreso" ? "warning" :
            manto.estado === "programado" ? "info" : "outline"
          }>
            {manto.estado_display}
          </Badge>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        {canStart && (
          <Button onClick={handleIniciar} className="bg-emerald-600 hover:bg-emerald-700">
            <Play className="h-4 w-4" /> Iniciar
          </Button>
        )}
        {canCancel && (
          <Button variant="outline" onClick={handleCancelar}>
            <XCircle className="h-4 w-4" /> Cancelar
          </Button>
        )}
      </div>

      {/* Info cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm font-medium">Programado</p>
              <p className="text-sm text-muted-foreground">
                {new Date(manto.fecha_programada).toLocaleString("es-CL")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <User className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm font-medium">Asignado a</p>
              <p className="text-sm text-muted-foreground">
                {manto.asignado_a_nombre || "Sin asignar"}
              </p>
              {manto.estado === "programado" && (
                <div className="flex gap-2 mt-1">
                  <select
                    value={asignacion}
                    onChange={(e) => setAsignacion(e.target.value)}
                    className="rounded border bg-background px-2 py-0.5 text-xs flex-1"
                  >
                    <option value="">Seleccionar técnico...</option>
                    {tecnicos.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name} ({t.username})
                      </option>
                    ))}
                  </select>
                  <Button size="sm" variant="outline" onClick={handleAsignar}>
                    Asignar
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <DollarSign className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm font-medium">Costo Total</p>
              <p className="text-sm text-muted-foreground">
                {manto.costo_total
                  ? `$${parseInt(manto.costo_total).toLocaleString("es-CL")}`
                  : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle2 className={`h-8 w-8 ${manto.resultado ? "text-emerald-500" : "text-muted-foreground"}`} />
            <div>
              <p className="text-sm font-medium">Resultado</p>
              <p className="text-sm text-muted-foreground">
                {manto.resultado || "Pendiente"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "detalle" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Descripción</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {manto.descripcion || "Sin descripción"}
              </p>
              {manto.notas_resolucion && (
                <div className="mt-4 p-3 rounded-lg bg-muted">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Notas de resolución:</p>
                  <p className="text-sm">{manto.notas_resolucion}</p>
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Información</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Máquina</span>
                <span className="font-medium">{manto.maquina_info}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tipo</span>
                <span>{manto.tipo_display}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Prioridad</span>
                <Badge variant={
                  manto.prioridad === "alta" ? "danger" :
                  manto.prioridad === "media" ? "warning" : "info"
                }>{manto.prioridad_display}</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Duración estimada</span>
                <span>{manto.duracion_estimada ? `${manto.duracion_estimada} min` : "—"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Fecha inicio</span>
                <span>{manto.fecha_inicio ? new Date(manto.fecha_inicio).toLocaleString("es-CL") : "—"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Fecha completado</span>
                <span>{manto.fecha_completado ? new Date(manto.fecha_completado).toLocaleString("es-CL") : "—"}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "notas" && (
        <Card>
          <CardHeader>
            <CardTitle>Línea de Tiempo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {notas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin eventos registrados</p>
              ) : (
                <div className="relative pl-6 space-y-4">
                  <div className="absolute left-2.5 top-0 bottom-0 w-px bg-border" />
                  {notas.map((nota) => (
                    <div key={nota.id} className="relative">
                      <div className={`absolute -left-4 mt-1.5 h-3 w-3 rounded-full border-2 ${
                        nota.tipo === "cierre" ? "border-emerald-500 bg-emerald-100" :
                        nota.tipo === "cambio_estado" ? "border-blue-500 bg-blue-100" :
                        "border-gray-400 bg-gray-100"
                      }`} />
                      <div className="ml-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{nota.usuario_nombre || "Sistema"}</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(nota.creada_en).toLocaleString("es-CL")}
                          </span>
                          <Badge variant="outline" className="text-xs">{nota.tipo}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">{nota.contenido}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "piezas" && (
        <Card>
          <CardHeader>
            <CardTitle>Piezas Utilizadas</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pieza</TableHead>
                  <TableHead>Cantidad</TableHead>
                  <TableHead>Costo Unit.</TableHead>
                  <TableHead>Costo Total</TableHead>
                  <TableHead>Proveedor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {piezas.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.nombre}</TableCell>
                    <TableCell>{p.cantidad}</TableCell>
                    <TableCell>${parseFloat(p.costo_unitario).toLocaleString("es-CL")}</TableCell>
                    <TableCell>${parseFloat(p.costo_total).toLocaleString("es-CL")}</TableCell>
                    <TableCell className="text-muted-foreground">{p.proveedor || "—"}</TableCell>
                  </TableRow>
                ))}
                {piezas.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                      Sin piezas registradas
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {canComplete && (
              <div className="mt-4 p-4 border rounded-lg">
                <h4 className="text-sm font-medium mb-3">Agregar pieza</h4>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={newPieza.nombre}
                    onChange={(e) => setNewPieza({ ...newPieza, nombre: e.target.value })}
                    placeholder="Nombre de la pieza"
                    className="flex-1 min-w-[150px] rounded border px-3 py-1.5 text-sm"
                  />
                  <input
                    type="number"
                    value={newPieza.cantidad}
                    onChange={(e) => setNewPieza({ ...newPieza, cantidad: parseInt(e.target.value) || 1 })}
                    placeholder="Cant."
                    className="w-20 rounded border px-3 py-1.5 text-sm"
                  />
                  <input
                    type="number"
                    value={newPieza.costo_unitario}
                    onChange={(e) => setNewPieza({ ...newPieza, costo_unitario: e.target.value })}
                    placeholder="Costo unit."
                    className="w-28 rounded border px-3 py-1.5 text-sm"
                  />
                  <Button size="sm" onClick={handleAddPieza}>Agregar</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "completar" && canComplete && (
        <Card>
          <CardHeader>
            <CardTitle>Completar Mantenimiento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Resultado</label>
              <select
                value={completarForm.resultado}
                onChange={(e) => setCompletarForm({ ...completarForm, resultado: e.target.value })}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              >
                <option value="exitoso">✅ Exitoso</option>
                <option value="parcial">⚠️ Parcial</option>
                <option value="fallido">❌ Fallido</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Notas de resolución</label>
              <textarea
                value={completarForm.notas_resolucion}
                onChange={(e) => setCompletarForm({ ...completarForm, notas_resolucion: e.target.value })}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm min-h-[100px]"
                placeholder="Describe lo que se hizo..."
              />
            </div>
            {/* Subida de fotos */}
            <div>
              <label className="text-sm font-medium mb-2 block">Fotos del trabajo realizado</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {imagenes.map((img) => (
                  <div key={img.id} className="relative group">
                    <img
                      src={img.imagen}
                      alt={img.descripcion || "Foto"}
                      className="h-20 w-20 rounded-lg object-cover border"
                    />
                    <div className="absolute inset-0 bg-black/40 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <a href={img.imagen} target="_blank" className="text-white text-xs underline">Ver</a>
                    </div>
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 cursor-pointer rounded-lg border-2 border-dashed p-4 text-center hover:bg-accent transition-colors">
                <Upload className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {subiendoImagen ? "Subiendo..." : "Agregar foto"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSubirImagen}
                  className="hidden"
                  disabled={subiendoImagen}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Costo repuestos ($)</label>
                <input
                  type="number"
                  value={completarForm.costo_repuestos}
                  onChange={(e) => setCompletarForm({ ...completarForm, costo_repuestos: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Costo mano de obra ($)</label>
                <input
                  type="number"
                  value={completarForm.costo_mano_obra}
                  onChange={(e) => setCompletarForm({ ...completarForm, costo_mano_obra: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
            <Button onClick={handleCompletar} className="w-full bg-emerald-600 hover:bg-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Completar Mantenimiento
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
