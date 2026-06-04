import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import api from "@/lib/api";
import type { Maquina, SlotMaquina, Mantenimiento, Alerta } from "@/types";
import {
  ArrowLeft, Coffee, Thermometer, Wrench,
  Bell, Package, AlertTriangle,
} from "lucide-react";

interface MaquinaDashboard {
  maquina: Maquina;
  slots: (SlotMaquina & { porcentaje: number })[];
  mantenimientos: Mantenimiento[];
  alertas_activas: Alerta[];
  ultimo_iot: { temperatura: number | null; recibido_en: string | null } | null;
}

export function MaquinaDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState<MaquinaDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/maquinas/${id}/dashboard/`).then((res) => {
      setData(res.data);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (!data) {
    return <div className="py-8 text-center text-muted-foreground">Máquina no encontrada</div>;
  }

  const { maquina, slots, mantenimientos, alertas_activas, ultimo_iot } = data;

  return (
    <div className="space-y-6">
      {/* Back + Header */}
      <div className="flex items-center gap-4">
        <Link to="/maquinas">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <Coffee className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{maquina.numero_serie}</h1>
            <p className="text-sm text-muted-foreground">{maquina.tipo_display} · {maquina.modelo}</p>
          </div>
        </div>
        <Badge variant={
          maquina.estado === "activa" ? "success" :
          maquina.estado === "en_mantenimiento" ? "warning" : "danger"
        } className="ml-auto">
          {maquina.estado_display}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* IoT Card */}
        {ultimo_iot && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Thermometer className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm">Última Telemetría</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-2xl font-bold">
                    {ultimo_iot.temperatura !== null ? `${ultimo_iot.temperatura}°C` : "N/A"}
                  </p>
                  <p className="text-xs text-muted-foreground">Temperatura</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {ultimo_iot.recibido_en
                      ? new Date(ultimo_iot.recibido_en).toLocaleString("es-CL")
                      : "Sin datos"}
                  </p>
                  <p className="text-xs text-muted-foreground">Último ping</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stock Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm">Inventario</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{maquina.stock_actual}/{maquina.capacidad_total}</p>
            <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  maquina.stock_percent > 50 ? "bg-emerald-500" :
                  maquina.stock_percent > 25 ? "bg-amber-500" : "bg-red-500"
                }`}
                style={{ width: `${maquina.stock_percent}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Alertas Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm">Alertas</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {alertas_activas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin alertas activas</p>
            ) : (
              <div className="space-y-2">
                {alertas_activas.map((a) => (
                  <div key={a.id} className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                    <span className="truncate">{a.titulo}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Slots Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Slots</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Slot</TableHead>
                <TableHead>Producto</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Capacidad</TableHead>
                <TableHead>%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {slots.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.numero_slot}</TableCell>
                  <TableCell>{s.producto_nombre || "—"}</TableCell>
                  <TableCell>{s.cantidad_actual}</TableCell>
                  <TableCell>{s.capacidad}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full rounded-full ${
                          s.porcentaje > 50 ? "bg-emerald-500" :
                          s.porcentaje > 25 ? "bg-amber-500" : "bg-red-500"
                        }`} style={{ width: `${s.porcentaje}%` }} />
                      </div>
                      <span className="text-xs">{s.porcentaje}%</span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {slots.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Sin slots configurados
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Mantenimientos recientes */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Mantenimientos</CardTitle>
            <Link to="/mantenimiento">
              <Button variant="outline" size="sm">Ver todos</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Programado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mantenimientos.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.titulo}</TableCell>
                  <TableCell>{m.tipo_display}</TableCell>
                  <TableCell>
                    <Badge variant={
                      m.estado === "completado" ? "success" :
                      m.estado === "en_progreso" ? "warning" : "outline"
                    }>{m.estado_display}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(m.fecha_programada).toLocaleDateString("es-CL")}
                  </TableCell>
                </TableRow>
              ))}
              {mantenimientos.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    Sin mantenimientos registrados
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
