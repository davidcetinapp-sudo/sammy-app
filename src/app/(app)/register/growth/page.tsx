import { redirect } from "next/navigation";

/** M5 implementó Crecimiento bajo /health — este slug de registro rápido reutiliza ese formulario. */
export default function RegisterGrowthRedirect() {
  redirect("/health/growth/new");
}
