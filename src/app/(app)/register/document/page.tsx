import { redirect } from "next/navigation";

/** M5 implementó Documentos bajo /health — este slug de registro rápido reutiliza ese formulario. */
export default function RegisterDocumentRedirect() {
  redirect("/health/documents/new");
}
