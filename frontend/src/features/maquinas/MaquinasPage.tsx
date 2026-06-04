import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import type { Maquina } from "@/types";
import { Coffee, Search, Filter, Plus } from "lucide-react";
import { toast } from "sonner";

const estadoColors: Record<string, "success" | "warning" | "danger" | "info" | "outline"> = {
  activa: "success",
  en_mantenimiento: "warning",
  fuera_de_servicio: "danger",
  pendiente_instalacion: "info",
};

export function MaquinasPage() {
  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState("");

  useEffect(() => {
    api.get("/maquinas/").then((res) => {
      setMaquinas(res.data.results ?? res.data);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = maquinas.filter((m) =>
    m.numero_serie.toLowerCase().includes(filtro.toLowerCase()) ||
    m.modelo.toLowerCase().includes(filtro.toLowerCase()) ||
    m.condominio?.toLowerCase().includes(filtro.toLowerCase())
  );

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
          <h1 className="text-2xl font-bold">Máquinas</h1>
          <p className="text-sm text-muted-foreground">{maquinas.length} máquinas registradas</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Buscar máquinas..."
              className="w-64 rounded-lg border bg-background py-2 pl-10 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <Button variant="outline" size="icon">
            <Filter className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((m) => (
          <Link key={m.id} to={`/maquinas/${m.id}`}>
            <Card className="transition-all hover:shadow-md hover:-translate-y-0.5 cursor-pointer h-full">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <Coffee className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-sm">{m.numero_serie}</CardTitle>
                      <p className="text-xs text-muted-foreground">{m.tipo_display}</p>
                    </div>
                  </div>
                  <Badge variant={m.iot_habilitado ? "info" : "outline"}>
                    {m.iot_habilitado ? "IoT" : "Manual"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Estado</span>
                    <Badge variant={estadoColors[m.estado] || "outline"}>
                      {m.estado_display}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Stock</span>
                    <span className="font-medium">{m.stock_actual}/{m.capacidad_total}</span>
                  </div>

                  {/* Stock bar */}
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        m.stock_percent > 50 ? "bg-emerald-500" :
                        m.stock_percent > 25 ? "bg-amber-500" : "bg-red-500"
                      }`}
                      style={{ width: `${m.stock_percent}%` }}
                    />
                  </div>

                  <p className="text-xs text-muted-foreground truncate">
                    {m.condominio || "Sin ubicación"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
