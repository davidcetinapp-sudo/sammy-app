import { redirect } from "next/navigation";

/** M5 implementó Vacunas bajo /health — este slug de registro rápido reutiliza ese formulario. */
export default function RegisterVaccineRedirect() {
  redirect("/health/vaccines/new");
}
