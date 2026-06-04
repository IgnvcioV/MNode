import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import api from "@/lib/api";
import type { SlotMaquina } from "@/types";
import { ClipboardCheck, Search, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export function InventarioPage() {
  const [slots, setSlots] = useState<SlotMaquina[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    api.get("/slots/").then((res) => {
      setSlots(res.data.results ?? res.data);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = slots.filter((s) =>
    (s.producto_nombre?.toLowerCase() || "").includes(filter.toLowerCase())
  );

  const lowStock = slots.filter((s) => s.porcentaje < 25).length;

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
          <h1 className="text-2xl font-bold">Inventario</h1>
          <p className="text-sm text-muted-foreground">
            {slots.length} slots · {lowStock} con stock bajo
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={filter} onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtrar por producto..."
              className="w-64 rounded-lg border bg-background py-2 pl-10 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Máquina</TableHead>
                <TableHead>Slot</TableHead>
                <TableHead>Producto</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Capacidad</TableHead>
                <TableHead>%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-sm">{s.maquina}</TableCell>
                  <TableCell>{s.numero_slot}</TableCell>
                  <TableCell>{s.producto_nombre || "—"}</TableCell>
                  <TableCell>
                    <span className={
                      s.cantidad_actual === 0 ? "text-red-500 font-medium" :
                      s.porcentaje < 25 ? "text-amber-500 font-medium" : ""
                    }>
                      {s.cantidad_actual}
                    </span>
                  </TableCell>
                  <TableCell>{s.capacidad}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full rounded-full ${
                          s.porcentaje > 50 ? "bg-emerald-500" :
                          s.porcentaje > 25 ? "bg-amber-500" : "bg-red-500"
                        }`} style={{ width: `${s.porcentaje}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground">{s.porcentaje}%</span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No hay slots configurados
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
