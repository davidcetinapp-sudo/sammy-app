import Image from "next/image";

/**
 * Confirmación tras registrar algo, con "Deshacer" (sección 11: "undo
 * cuando sea seguro") antes de que el usuario decida salir. Se queda
 * en la misma pantalla — no navega solo — para que deshacer sea
 * realmente reversible sin perder contexto.
 */
export function SavedConfirmation({
  message,
  onUndo,
  onDone,
  undoing,
}: {
  message: string;
  onUndo: () => void;
  onDone: () => void;
  undoing: boolean;
}) {
  return (
    <div className="bg-surface shadow-sammy flex flex-col items-center gap-4 rounded-lg p-6 text-center">
      <Image
        src="/mascots/sammy-reminders.png"
        alt=""
        width={72}
        height={72}
        className="rounded-2xl"
      />
      <p className="text-text-primary font-semibold">{message}</p>
      <div className="flex w-full flex-col gap-2">
        <button
          type="button"
          onClick={onDone}
          className="rounded-pill bg-teal shadow-sammy w-full px-6 py-3 text-base font-bold text-white transition-transform active:scale-[0.98]"
        >
          Listo
        </button>
        <button
          type="button"
          onClick={onUndo}
          disabled={undoing}
          className="rounded-pill text-coral w-full px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {undoing ? "Deshaciendo…" : "Deshacer"}
        </button>
      </div>
    </div>
  );
}
