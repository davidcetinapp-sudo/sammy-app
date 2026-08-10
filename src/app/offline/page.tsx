import Image from "next/image";

export const metadata = {
  title: "Sin conexión",
};

/**
 * Fallback de navegación cuando el service worker no puede resolver una
 * petición de documento y tampoco hay caché disponible (primera visita
 * sin red). Las pantallas ya visitadas siguen funcionando gracias al
 * precache de Serwist + los datos locales en IndexedDB (docs/OFFLINE_SYNC.md).
 */
export default function OfflinePage() {
  return (
    <main className="bg-background flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <Image
        src="/mascots/sammy-reminders.png"
        alt=""
        width={112}
        height={112}
        className="shadow-sammy rounded-3xl"
        priority
      />
      <h1 className="text-text-primary text-xl font-extrabold">Estás sin conexión</h1>
      <p className="text-text-secondary max-w-sm text-sm">
        SAMMY no pudo cargar esta pantalla porque todavía no la habías visitado con
        internet. Lo que ya registraste sigue disponible en Hoy, Historia y Salud. En
        cuanto vuelva la conexión, SAMMY sincroniza automáticamente.
      </p>
    </main>
  );
}
