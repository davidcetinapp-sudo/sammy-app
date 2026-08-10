import { redirect } from "next/navigation";

/**
 * La raíz no renderiza contenido propio: decide entre onboarding y la
 * app principal. La lógica de "¿ya existe un perfil local?" se añade en
 * M1 (docs/PROGRESS.md); por ahora siempre entra a /today para poder
 * verificar el shell de navegación end to end.
 */
export default function RootPage() {
  redirect("/today");
}
