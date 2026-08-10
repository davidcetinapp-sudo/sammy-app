"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Envoltorio de next-themes configurado para SAMMY.
 *
 * - attribute="class" porque los tokens de dark mode viven en `.dark`
 *   (src/app/globals.css), no en estilos duplicados por pantalla.
 * - defaultTheme="system" respeta la preferencia del dispositivo la
 *   primera vez; el usuario puede fijar claro/oscuro en Configuración
 *   (sección 73 del master doc).
 */
export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
