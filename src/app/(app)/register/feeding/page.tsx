"use client";

import { useState } from "react";
import { Milk, Baby as BabyIcon, Wheat } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import {
  createFeedingSession,
  removeFeedingSession,
} from "@/db/repositories/feeding-repository";
import { QuickLogHeader } from "@/features/register/quick-log-header";
import { SavedConfirmation } from "@/features/register/saved-confirmation";
import { BackfillTimeField } from "@/features/register/backfill-time-field";
import { AreaGuard } from "@/features/permissions/area-guard";
import { cn } from "@/lib/cn";
import type { FeedingSessionRecord } from "@/db/schema";

type Method = FeedingSessionRecord["method"];

interface SaveFeedingInput {
  method: Method;
  side?: FeedingSessionRecord["side"];
  bottleContent?: FeedingSessionRecord["bottleContent"];
  amountMl?: number;
  food?: string;
}

export default function RegisterFeedingPage() {
  return (
    <AreaGuard area="routine" mode="edit">
      <RegisterFeedingForm />
    </AreaGuard>
  );
}

function RegisterFeedingForm() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [method, setMethod] = useState<Method | null>(null);
  const [lastSaved, setLastSaved] = useState<FeedingSessionRecord | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [pending, setPending] = useState(false);
  const [atOverride, setAtOverride] = useState<string | null>(null);

  async function save(input: SaveFeedingInput) {
    if (!baby || !session || pending) return;
    setPending(true);
    try {
      const at = atOverride ?? new Date().toISOString();
      const record = await createFeedingSession(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          method: input.method,
          startedAt: at,
          endedAt: at,
          side: input.side,
          bottleContent: input.bottleContent,
          amountMl: input.amountMl,
          food: input.food,
        },
        session.uid,
      );
      setLastSaved(record);
      setAtOverride(null);
    } finally {
      setPending(false);
    }
  }

  async function undo() {
    if (!lastSaved) return;
    setUndoing(true);
    try {
      await removeFeedingSession(lastSaved.id);
      setLastSaved(null);
      setMethod(null);
    } finally {
      setUndoing(false);
    }
  }

  if (lastSaved) {
    return (
      <div className="flex flex-col gap-6">
        <QuickLogHeader title="Alimentación" />
        <SavedConfirmation
          message="Alimentación registrada"
          onUndo={undo}
          onDone={() => {
            setLastSaved(null);
            setMethod(null);
          }}
          undoing={undoing}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <QuickLogHeader title="Alimentación" />

      {!method ? (
        <div className="flex flex-col gap-3">
          <MethodButton
            icon={BabyIcon}
            label="Lactancia"
            onClick={() => setMethod("breastfeeding")}
          />
          <MethodButton icon={Milk} label="Biberón" onClick={() => setMethod("bottle")} />
          <MethodButton
            icon={Wheat}
            label="Alimentación complementaria"
            onClick={() => setMethod("solid")}
          />
        </div>
      ) : method === "breastfeeding" ? (
        <div className="flex flex-col gap-3">
          <BackfillTimeField label="Hora" value={atOverride} onChange={setAtOverride} />
          <p className="text-text-secondary text-sm">¿De qué lado?</p>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => save({ method: "breastfeeding", side: "left" })}
              className="border-border bg-surface text-text-primary flex-1 rounded-lg border p-4 font-semibold disabled:opacity-60"
            >
              Izquierda
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => save({ method: "breastfeeding", side: "right" })}
              className="border-border bg-surface text-text-primary flex-1 rounded-lg border p-4 font-semibold disabled:opacity-60"
            >
              Derecha
            </button>
          </div>
        </div>
      ) : method === "bottle" ? (
        <div className="flex flex-col gap-3">
          <BackfillTimeField label="Hora" value={atOverride} onChange={setAtOverride} />
          <BottleForm pending={pending} onSave={save} />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <BackfillTimeField label="Hora" value={atOverride} onChange={setAtOverride} />
          <SolidForm pending={pending} onSave={save} />
        </div>
      )}
    </div>
  );
}

function MethodButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Milk;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border-border bg-surface flex items-center gap-3 rounded-lg border p-4 text-left"
    >
      <Icon className="text-blue h-6 w-6" />
      <span className="text-text-primary font-semibold">{label}</span>
    </button>
  );
}

function BottleForm({
  pending,
  onSave,
}: {
  pending: boolean;
  onSave: (input: SaveFeedingInput) => void;
}) {
  const [content, setContent] =
    useState<NonNullable<FeedingSessionRecord["bottleContent"]>>("breast_milk");
  const [amount, setAmount] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex gap-2">
        {(["breast_milk", "formula", "other"] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setContent(c)}
            className={cn(
              "flex-1 rounded-md border px-3 py-2.5 text-sm font-semibold",
              content === c
                ? "border-teal bg-surface-muted text-text-primary"
                : "border-border text-text-secondary",
            )}
          >
            {c === "breast_milk" ? "Leche materna" : c === "formula" ? "Fórmula" : "Otro"}
          </button>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Cantidad (ml)</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
          placeholder="120"
        />
      </label>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          onSave({
            method: "bottle",
            bottleContent: content,
            amountMl: amount ? Number(amount) : undefined,
          })
        }
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-60"
      >
        Guardar
      </button>
    </div>
  );
}

function SolidForm({
  pending,
  onSave,
}: {
  pending: boolean;
  onSave: (input: SaveFeedingInput) => void;
}) {
  const [food, setFood] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Alimento</span>
        <input
          type="text"
          value={food}
          onChange={(e) => setFood(e.target.value)}
          placeholder="Puré de manzana"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <button
        type="button"
        disabled={pending || !food.trim()}
        onClick={() => onSave({ method: "solid", food: food.trim() })}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}
