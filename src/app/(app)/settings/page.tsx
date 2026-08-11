"use client";

import Link from "next/link";
import { ArrowLeft, Sun, Moon, MonitorSmartphone } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/cn";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { useHasMounted } from "@/hooks/use-has-mounted";

const THEME_OPTIONS = [
  { value: "system", label: "Sistema", icon: MonitorSmartphone },
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
] as const;

/**
 * Configuración (sección 73 del master doc). El toggle de tema es
 * funcional de punta a punta; el resto de secciones son honestas
 * sobre qué milestone las implementa — nunca simulan estar activas.
 */
export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">Configuración</h1>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-text-secondary text-sm font-semibold">Apariencia</h2>
        <div className="flex gap-2">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTheme(opt.value)}
              className={cn(
                "flex flex-1 flex-col items-center gap-1.5 rounded-md border px-3 py-3 text-xs font-semibold",
                mounted && theme === opt.value
                  ? "border-teal bg-surface-muted text-text-primary"
                  : "border-border text-text-secondary",
              )}
            >
              <opt.icon className="h-5 w-5" />
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <SettingsRow
        title="Firebase / nube"
        description={
          isFirebaseConfigured()
            ? "Conectado — tus datos sincronizan al recuperar internet."
            : "Sin configurar — SAMMY funciona 100% local en este dispositivo."
        }
      />
      <SettingsRow
        title="Unidades e idioma"
        description="kg/lb, cm/in, ml/oz, 12/24h — configurable desde M3."
      />
      <SettingsLinkRow
        href="/settings/notifications"
        title="Notificaciones"
        description="Silenciar por tipo de recordatorio, activar avisos locales del navegador."
      />
      <SettingsLinkRow
        href="/settings/privacy"
        title="Privacidad y datos"
        description="Exportar tus datos o borrar todo lo guardado en este dispositivo."
      />
      <SettingsRow
        title="Inteligencia artificial"
        description="Documentos procesados con Gemini si hay API key configurada, o con un proveedor de prueba local si no — nunca sin tu confirmación explícita."
      />

      <p className="text-text-secondary pt-2 text-center text-xs">SAMMY v0.1.0 (M1)</p>
    </div>
  );
}

function SettingsRow({ title, description }: { title: string; description: string }) {
  return (
    <div className="border-border bg-surface rounded-lg border p-4">
      <h2 className="text-text-primary text-sm font-bold">{title}</h2>
      <p className="text-text-secondary mt-0.5 text-sm">{description}</p>
    </div>
  );
}

function SettingsLinkRow({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link href={href} className="border-border bg-surface block rounded-lg border p-4">
      <h2 className="text-text-primary text-sm font-bold">{title}</h2>
      <p className="text-text-secondary mt-0.5 text-sm">{description}</p>
    </Link>
  );
}
