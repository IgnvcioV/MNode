import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import type { Alerta } from "@/types";
import { Bell, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export function AlertasPage() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/alertas/").then((res) => {
      setAlertas(res.data.results ?? res.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleResolver = async (id: number) => {
    try {
      await api.patch(`/alertas/${id}/resolver/`);
      setAlertas(alertas.map((a) => a.id === id ? { ...a, resuelta: true } : a));
      toast.success("Alerta resuelta");
    } catch {
      toast.error("Error al resolver alerta");
    }
  };

  const activas = alertas.filter((a) => !a.resuelta);
  const criticas = activas.filter((a) => a.severidad === "critical");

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
          <h1 className="text-2xl font-bold">Alertas</h1>
          <p className="text-sm text-muted-foreground">
            {activas.length} activas ({criticas.length} críticas)
          </p>
        </div>
      </div>

      {alertas.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mb-3" />
            <p className="text-lg font-medium">Todo en orden</p>
            <p className="text-sm text-muted-foreground">No hay alertas registradas</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {alertas.map((a) => (
            <Card key={a.id} className={`transition-all ${a.resuelta ? "opacity-60" : ""}`}>
              <CardContent className="flex items-start gap-4 p-4">
                <div className={`rounded-lg p-2 ${
                  a.severidad === "critical" ? "bg-red-100" :
                  a.severidad === "warning" ? "bg-amber-100" : "bg-sky-100"
                }`}>
                  <AlertTriangle className={`h-5 w-5 ${
                    a.severidad === "critical" ? "text-red-600" :
                    a.severidad === "warning" ? "text-amber-600" : "text-sky-600"
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{a.titulo}</p>
                    <Badge variant={
                      a.severidad === "critical" ? "danger" :
                      a.severidad === "warning" ? "warning" : "info"
                    }>
                      {a.tipo_display}
                    </Badge>
                    {a.resuelta && (
                      <Badge variant="outline">Resuelta</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{a.descripcion}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span>Máquina: {a.maquina_info}</span>
                    <span>·</span>
                    <span>{new Date(a.created_at).toLocaleString("es-CL")}</span>
                  </div>
                </div>
                {!a.resuelta && (
                  <Button
                    variant="outline" size="sm"
                    onClick={() => handleResolver(a.id)}
                  >
                    Resolver
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
