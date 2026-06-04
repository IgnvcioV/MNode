import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useOfflineStore } from "@/stores/offlineStore";
import { AppLayout } from "@/components/layout/AppLayout";
import { OnlineIndicator } from "@/components/layout/OnlineIndicator";
import { LoginPage } from "@/features/auth/LoginPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { CondominiosPage } from "@/features/condominios/CondominiosPage";
import { MaquinasPage } from "@/features/maquinas/MaquinasPage";
import { MaquinaDetailPage } from "@/features/maquinas/MaquinaDetailPage";
import { ProductosPage } from "@/features/productos/ProductosPage";
import { InventarioPage } from "@/features/inventario/InventarioPage";
import { MantenimientoPage } from "@/features/mantenimiento/MantenimientoPage";
import { MantenimientoDetailPage } from "@/features/mantenimiento/MantenimientoDetailPage";
import { MantenimientoCalendar } from "@/features/mantenimiento/MantenimientoCalendar";
import { MantenimientoForm } from "@/features/mantenimiento/MantenimientoForm";
import { IoTDashboardPage } from "@/features/iot/IoTDashboardPage";
import { AlertasPage } from "@/features/alertas/AlertasPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { loadUser } = useAuthStore();
  const initOffline = useOfflineStore((s) => s.init);

  useEffect(() => {
    loadUser();
    initOffline();
  }, [loadUser, initOffline]);

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="condominios" element={<CondominiosPage />} />
          <Route path="maquinas" element={<MaquinasPage />} />
          <Route path="maquinas/:id" element={<MaquinaDetailPage />} />
          <Route path="productos" element={<ProductosPage />} />
          <Route path="inventario" element={<InventarioPage />} />
          <Route path="mantenimiento" element={<MantenimientoPage />} />
          <Route path="mantenimiento/:id" element={<MantenimientoDetailPage />} />
          <Route path="mantenimiento/calendario" element={<MantenimientoCalendar />} />
          <Route path="mantenimiento/nuevo" element={<MantenimientoForm />} />
          <Route path="alertas" element={<AlertasPage />} />
          <Route path="iot" element={<IoTDashboardPage />} />
        </Route>
      </Routes>
      <OnlineIndicator />
    </>
  );
}
