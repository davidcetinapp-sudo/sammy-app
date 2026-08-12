import { BottomNav } from "@/components/nav/bottom-nav";
import { OfflineBanner } from "@/components/pwa/offline-banner";
import { ConflictBanner } from "@/components/pwa/conflict-banner";
import { ReminderPushWatcher } from "@/features/notifications/reminder-push-watcher";

/**
 * Shell de la app principal (rutas con navegación inferior). El
 * onboarding vive fuera de este grupo de rutas — no debe mostrar la
 * bottom nav todavía (perfil/familia no existen). El guard de sesión
 * real (`AuthGate`, M8-P1-b) vive en el layout raíz — cubre también
 * onboarding, no solo estas rutas.
 */
export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-1 flex-col md:max-w-2xl">
      <ReminderPushWatcher />
      <OfflineBanner />
      <ConflictBanner />
      <div className="flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
