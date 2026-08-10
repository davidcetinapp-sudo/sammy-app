import { redirect } from "next/navigation";

/** M5 implementó Exámenes bajo /health — este slug de registro rápido reutiliza ese formulario. */
export default function RegisterExamRedirect() {
  redirect("/health/exams/new");
}
