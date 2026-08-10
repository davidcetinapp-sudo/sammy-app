import { redirect } from "next/navigation";

/** M5 implementó Tratamientos bajo /health — este slug de registro rápido reutiliza ese formulario. */
export default function RegisterMedicationRedirect() {
  redirect("/health/treatments/new");
}
