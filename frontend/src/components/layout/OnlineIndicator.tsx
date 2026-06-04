import { useEffect } from "react";
import { useOfflineStore } from "@/stores/offlineStore";
import { Upload, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function OnlineIndicator() {
  const { isOnline, pendingCount, isSyncing, refreshPendingCount } = useOfflineStore();

  useEffect(() => {
    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, 5000);
    return () => clearInterval(interval);
  }, [refreshPendingCount]);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2">
      {/* Pending sync count */}
      {pendingCount > 0 && (
        <div className="flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
          {isSyncing ? (
            <Upload className="h-3.5 w-3.5 animate-bounce" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          {pendingCount} pendiente{pendingCount !== 1 ? "s" : ""}
        </div>
      )}

      {/* Online/offline status */}
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-lg transition-all",
          isOnline ? "bg-emerald-500 text-white" : "bg-red-500 text-white",
        )}
      >
        {isOnline ? (
          <Wifi className="h-3.5 w-3.5" />
        ) : (
          <WifiOff className="h-3.5 w-3.5" />
        )}
        {isOnline ? "En línea" : "Sin conexión"}
      </div>
    </div>
  );
}
