import { redirect } from "next/navigation";

/** M5 implementó Consultas bajo /health — este slug de registro rápido reutiliza ese formulario. */
export default function RegisterConsultationRedirect() {
  redirect("/health/consultations/new");
}
