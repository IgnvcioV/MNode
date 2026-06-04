import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import type { Maquina, User } from "@/types";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";

export function MantenimientoForm() {
  const navigate = useNavigate();
  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [tecnicos, setTecnicos] = useState<User[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    maquina: "",
    tipo: "preventivo",
    prioridad: "media",
    titulo: "",
    descripcion: "",
    fecha_programada: "",
    hora_programada: "",
    asignado_a: "",
    duracion_estimada: "60",
  });

  useEffect(() => {
    Promise.all([
      api.get("/maquinas/"),
      api.get("/auth/users/?limit=100"),
    ]).then(([maqRes, userRes]) => {
      setMaquinas(maqRes.data.results ?? maqRes.data);
      const users = userRes.data.results ?? userRes.data;
      setTecnicos(users.filter((u: User) => u.rol === "tecnico"));
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.maquina || !form.titulo || !form.fecha_programada) {
      toast.error("Completa los campos obligatorios");
      return;
    }
    setSaving(true);
    try {
      const fecha = new Date(`${form.fecha_programada}T${form.hora_programada || "10:00"}`);
      await api.post("/mantenimientos/", {
        maquina: parseInt(form.maquina),
        tipo: form.tipo,
        prioridad: form.prioridad,
        titulo: form.titulo,
        descripcion: form.descripcion,
        fecha_programada: fecha.toISOString(),
        asignado_a: form.asignado_a ? parseInt(form.asignado_a) : null,
        duracion_estimada: parseInt(form.duracion_estimada),
      });
      toast.success("Mantenimiento creado exitosamente");
      navigate("/mantenimiento");
    } catch {
      toast.error("Error al crear mantenimiento");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/mantenimiento")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Nueva Orden de Mantenimiento</h1>
          <p className="text-sm text-muted-foreground">Programa un nuevo mantenimiento</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Máquina *</label>
                <select
                  value={form.maquina}
                  onChange={(e) => setForm({ ...form, maquina: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  required
                >
                  <option value="">Seleccionar máquina...</option>
                  {maquinas.filter((m) => m.activo).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.numero_serie} - {m.tipo_display} ({m.condominio || "Sin ubicación"})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Tipo</label>
                <select
                  value={form.tipo}
                  onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <option value="preventivo">Preventivo</option>
                  <option value="correctivo">Correctivo</option>
                  <option value="emergencia">Emergencia</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Prioridad</label>
                <select
                  value={form.prioridad}
                  onChange={(e) => setForm({ ...form, prioridad: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <option value="baja">Baja</option>
                  <option value="media">Media</option>
                  <option value="alta">Alta</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Asignar a</label>
                <select
                  value={form.asignado_a}
                  onChange={(e) => setForm({ ...form, asignado_a: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <option value="">Sin asignar</option>
                  {tecnicos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.first_name} {t.last_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Título *</label>
              <input
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                placeholder="Ej: Mantenimiento preventivo mensual"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Descripción</label>
              <textarea
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm min-h-[80px]"
                placeholder="Describe el trabajo a realizar..."
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Fecha *</label>
                <input
                  type="date"
                  value={form.fecha_programada}
                  onChange={(e) => setForm({ ...form, fecha_programada: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Hora</label>
                <input
                  type="time"
                  value={form.hora_programada}
                  onChange={(e) => setForm({ ...form, hora_programada: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  defaultValue="10:00"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Duración (min)</label>
                <input
                  type="number"
                  value={form.duracion_estimada}
                  onChange={(e) => setForm({ ...form, duracion_estimada: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  min="15"
                  step="15"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => navigate("/mantenimiento")}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Guardando..." : "Crear orden"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
