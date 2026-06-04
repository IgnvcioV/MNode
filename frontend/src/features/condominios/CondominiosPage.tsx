import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import api from "@/lib/api";
import type { Condominio, Ubicacion } from "@/types";
import { Building2, MapPin, Plus, Search } from "lucide-react";
import { toast } from "sonner";

export function CondominiosPage() {
  const [condominios, setCondominios] = useState<Condominio[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nombre: "", rut: "", direccion: "", comuna: "" });

  useEffect(() => {
    api.get("/condominios/").then((res) => {
      setCondominios(res.data.results ?? res.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/condominios/", form);
      setCondominios([data, ...condominios]);
      setShowForm(false);
      setForm({ nombre: "", rut: "", direccion: "", comuna: "" });
      toast.success("Condominio creado");
    } catch {
      toast.error("Error al crear condominio");
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Condominios</h1>
          <p className="text-sm text-muted-foreground">
            {condominios.length} condominios registrados
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" />
          Nuevo condominio
        </Button>
      </div>

      {/* Create form */}
      {showForm && (
        <Card>
          <CardContent className="p-4">
            <form onSubmit={handleCreate} className="flex flex-wrap gap-3">
              <input
                placeholder="Nombre" value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="flex-1 min-w-[200px] rounded-lg border bg-background px-3 py-2 text-sm"
                required
              />
              <input
                placeholder="RUT" value={form.rut}
                onChange={(e) => setForm({ ...form, rut: e.target.value })}
                className="w-40 rounded-lg border bg-background px-3 py-2 text-sm"
                required
              />
              <input
                placeholder="Dirección" value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                className="flex-1 min-w-[200px] rounded-lg border bg-background px-3 py-2 text-sm"
                required
              />
              <input
                placeholder="Comuna" value={form.comuna}
                onChange={(e) => setForm({ ...form, comuna: e.target.value })}
                className="w-40 rounded-lg border bg-background px-3 py-2 text-sm"
                required
              />
              <Button type="submit">Guardar</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Condominios list */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {condominios.map((c) => (
          <Card key={c.id} className="transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base">{c.nombre}</CardTitle>
                </div>
                <Badge variant={c.activo ? "success" : "outline"}>
                  {c.activo ? "Activo" : "Inactivo"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5" />
                  {c.direccion}, {c.comuna}
                </p>
                <p>RUT: {c.rut}</p>
                <p>Ubicaciones: {c.ubicaciones_count ?? 0}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
