import { useState, useEffect, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import type { Maquina } from "@/types";
import {
  Wifi, WifiOff, Thermometer, Droplets,
  AlertTriangle, Activity, Cpu, Battery,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Area, AreaChart,
} from "recharts";

interface IoTResumen {
  total_maquinas_iot: number;
  conectadas: number;
  desconectadas: number;
  porcentaje_conectividad: number;
  temperatura_promedio: number;
  temperatura_max: number;
  temperatura_min: number;
  alertas_activas_24h: number;
}

interface IoTMaquina {
  id: number;
  numero_serie: string;
  tipo: string;
  estado: string;
  condominio: string | null;
  conectada: boolean;
  ultimo_ping: string | null;
  ultimo_dato: {
    temperatura: number | null;
    humedad: number | null;
    puerta_abierta: boolean | null;
    senal_wifi: number | null;
    bateria_respaldo: number | null;
    recibido_en: string | null;
    codigos_error: number[];
  } | null;
  alertas_activas: boolean;
}

interface HistoricoPunto {
  timestamp: string;
  temperatura: number | null;
  humedad: number | null;
}

export function IoTDashboardPage() {
  const [resumen, setResumen] = useState<IoTResumen | null>(null);
  const [maquinas, setMaquinas] = useState<IoTMaquina[]>([]);
  const [historico, setHistorico] = useState<HistoricoPunto[]>([]);
  const [maquinaSeleccionada, setMaquinaSeleccionada] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    // Conectar WebSocket para tiempo real
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/iot/global/`;
    let ws: WebSocket | null = null;

    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === "iot_telemetry") {
          // Refrescar datos cuando llega nueva telemetría
          loadData();
        }
      };
      ws.onerror = () => {
        // WebSocket no disponible (modo dev), fallback a polling
      };
    } catch {
      // Fallback: polling cada 30s
      const interval = setInterval(loadData, 30000);
      return () => clearInterval(interval);
    }

    return () => {
      ws?.close();
    };
  }, []);

  const loadData = async () => {
    try {
      const [res, maq] = await Promise.all([
        api.get("/v2/iot/resumen/"),
        api.get("/v2/iot/maquinas/"),
      ]);
      setResumen(res.data);
      setMaquinas(maq.data);
    } finally {
      setLoading(false);
    }
  };

  const loadHistorico = async (maquinaId: number) => {
    setMaquinaSeleccionada(maquinaId);
    try {
      const { data } = await api.get(`/v2/iot/historico/${maquinaId}/?horas=24`);
      setHistorico(data.puntos || []);
    } catch {
      setHistorico([]);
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Monitoreo IoT</h1>
          <p className="text-sm text-muted-foreground">
            Telemetría en tiempo real de máquinas expendedoras
          </p>
        </div>
        <Badge variant={resumen && resumen.porcentaje_conectividad > 80 ? "success" : "warning"}>
          <Activity className="h-3.5 w-3.5 mr-1" />
          {resumen?.porcentaje_conectividad}% conectividad
        </Badge>
      </div>

      {/* Resumen cards */}
      {resumen && (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
          <Card className="border-l-4 border-l-emerald-500">
            <CardContent className="p-4 flex items-center gap-3">
              <Wifi className="h-8 w-8 text-emerald-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.conectadas}</p>
                <p className="text-xs text-muted-foreground">Conectadas</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
            <CardContent className="p-4 flex items-center gap-3">
              <WifiOff className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.desconectadas}</p>
                <p className="text-xs text-muted-foreground">Desconectadas</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4 flex items-center gap-3">
              <Thermometer className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.temperatura_promedio}°</p>
                <p className="text-xs text-muted-foreground">Temp. promedio</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.alertas_activas_24h}</p>
                <p className="text-xs text-muted-foreground">Alertas 24h</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4 flex items-center gap-3">
              <Cpu className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-2xl font-bold">{resumen.total_maquinas_iot}</p>
                <p className="text-xs text-muted-foreground">Total IoT</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Temperature chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Thermometer className="h-4 w-4" />
              Temperatura - Últimas 24h
              {maquinaSeleccionada && (
                <span className="text-muted-foreground font-normal">
                  (Máq #{maquinaSeleccionada})
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {historico.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                Selecciona una máquina para ver su histórico
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={historico}>
                  <defs>
                    <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={(v) => new Date(v).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}
                    className="text-xs text-muted-foreground"
                  />
                  <YAxis className="text-xs text-muted-foreground" domain={['auto', 'auto']} />
                  <Tooltip
                    labelFormatter={(v) => new Date(v).toLocaleString("es-CL")}
                    formatter={(value: number) => [`${value}°C`, "Temperatura"]}
                  />
                  <Area type="monotone" dataKey="temperatura" stroke="#3b82f6" fill="url(#tempGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Humidity chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Droplets className="h-4 w-4" />
              Humedad - Últimas 24h
            </CardTitle>
          </CardHeader>
          <CardContent>
            {historico.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                Selecciona una máquina para ver su histórico
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={historico}>
                  <defs>
                    <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={(v) => new Date(v).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}
                    className="text-xs text-muted-foreground"
                  />
                  <YAxis className="text-xs text-muted-foreground" domain={[0, 100]} unit="%" />
                  <Tooltip
                    labelFormatter={(v) => new Date(v).toLocaleString("es-CL")}
                    formatter={(value: number) => [`${value}%`, "Humedad"]}
                  />
                  <Area type="monotone" dataKey="humedad" stroke="#10b981" fill="url(#humGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Machine grid */}
      <Card>
        <CardHeader>
          <CardTitle>Máquinas IoT</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {maquinas.map((m) => (
              <button
                key={m.id}
                onClick={() => loadHistorico(m.id)}
                className={`text-left rounded-lg border p-4 transition-all hover:shadow-md ${
                  maquinaSeleccionada === m.id ? "ring-2 ring-primary" : ""
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-medium text-sm">{m.numero_serie}</p>
                    <p className="text-xs text-muted-foreground">{m.tipo}</p>
                  </div>
                  {m.conectada ? (
                    <Wifi className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <WifiOff className="h-4 w-4 text-red-500" />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Temperatura</span>
                    <p className="font-medium">
                      {m.ultimo_dato?.temperatura !== null && m.ultimo_dato?.temperatura !== undefined
                        ? `${m.ultimo_dato.temperatura}°C` : "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Humedad</span>
                    <p className="font-medium">
                      {m.ultimo_dato?.humedad !== null && m.ultimo_dato?.humedad !== undefined
                        ? `${m.ultimo_dato.humedad}%` : "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">WiFi</span>
                    <p className="font-medium">{m.ultimo_dato?.senal_wifi ?? "—"} dBm</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Batería</span>
                    <p className="font-medium">{m.ultimo_dato?.bateria_respaldo ?? "—"}%</p>
                  </div>
                </div>

                {m.alertas_activas && (
                  <div className="mt-2 flex items-center gap-1 text-xs text-red-500">
                    <AlertTriangle className="h-3 w-3" />
                    Alertas activas
                  </div>
                )}

                <p className="mt-2 text-[10px] text-muted-foreground">
                  {m.condominio || "Sin ubicación"}
                  {m.ultimo_dato?.recibido_en && ` · ${new Date(m.ultimo_dato.recibido_en).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}`}
                </p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
