import Image from "next/image";

export const metadata = { title: "Historia" };

/**
 * Timeline (sección 33 del master doc). El feed real de eventos llega
 * en M3 (rutina) — esta pantalla ya tiene su estado vacío definitivo,
 * no un placeholder de desarrollo.
 */
export default function HistoryPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text-primary text-xl font-extrabold">Historia</h1>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
        <Image
          src="/mascots/sammy-reminders.png"
          alt=""
          width={96}
          height={96}
          className="rounded-2xl"
        />
        <p className="text-text-secondary max-w-xs">
          Aquí verás la línea de tiempo de sueño, alimentación, pañales, salud y más,
          agrupada por día. Todavía no hay eventos registrados.
        </p>
      </div>
    </div>
  );
}
