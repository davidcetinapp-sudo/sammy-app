import "server-only";
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { DOCUMENT_EXTRACTOR_SYSTEM_PROMPT } from "@/ai/prompts/document-extractor-prompt";

/**
 * Route Handler server-side — el único lugar donde `GEMINI_API_KEY`
 * existe (sección 24/67 del master doc: "La API key siempre
 * server-side. No exponer secretos en JavaScript cliente"). El cliente
 * (`src/ai/providers/gemini.ts`) solo hace `fetch()` a esta ruta.
 *
 * Si la key no está configurada no rompe el desarrollo local — este es
 * un bloqueo de credencial externo (ver docs/PROGRESS.md), no un bug:
 * devolvemos un error tipado que el cliente traduce a "proveedor no
 * configurado" y `ai-service.ts` cae automáticamente al mock (ADR-010).
 */

const JSON_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    documentType: {
      type: "string",
      enum: [
        "prescription",
        "lab_result",
        "medical_order",
        "consultation",
        "vaccination",
        "discharge",
        "other",
      ],
    },
    date: { type: "string" },
    professional: {
      type: "object",
      properties: {
        name: { type: "string" },
        specialty: { type: "string" },
      },
    },
    institution: { type: "string" },
    patientName: { type: "string" },
    conclusions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          confidence: { type: "number" },
          evidence: { type: "string" },
        },
        required: ["text", "confidence"],
      },
    },
    instructions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          type: {
            type: "string",
            enum: ["medication", "exam", "follow_up", "measurement", "habit", "other"],
          },
          dueDate: { type: "string" },
          frequency: { type: "string" },
          duration: { type: "string" },
          confidence: { type: "number" },
          evidence: { type: "string" },
        },
        required: ["text", "type", "confidence"],
      },
    },
    medications: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          doseText: { type: "string" },
          frequencyText: { type: "string" },
          durationText: { type: "string" },
          confidence: { type: "number" },
          evidence: { type: "string" },
        },
        required: ["confidence"],
      },
    },
    exams: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          date: { type: "string" },
          confidence: { type: "number" },
          evidence: { type: "string" },
        },
        required: ["confidence"],
      },
    },
    followUps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          dueDate: { type: "string" },
          confidence: { type: "number" },
          evidence: { type: "string" },
        },
        required: ["text", "confidence"],
      },
    },
    flags: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          source: { type: "string", enum: ["document"] },
        },
        required: ["text", "source"],
      },
    },
    warnings: { type: "array", items: { type: "string" } },
  },
  required: [
    "documentType",
    "conclusions",
    "instructions",
    "medications",
    "exams",
    "followUps",
    "flags",
    "warnings",
  ],
};

interface ExtractRequestBody {
  documentText: string;
  fileBase64?: string;
  mimeType: string;
  fileName: string;
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      {
        error: "not_configured",
        message: "GEMINI_API_KEY no está configurada en este entorno.",
      },
      { status: 503 },
    );
  }

  let body: ExtractRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_request", message: "JSON inválido." },
      { status: 400 },
    );
  }

  if (typeof body.documentText !== "string" || (!body.documentText && !body.fileBase64)) {
    return NextResponse.json(
      { error: "invalid_request", message: "Falta documentText o fileBase64." },
      { status: 400 },
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    // "gemini-2.5-flash" quedó fuera de alcance para cuentas nuevas
    // (confirmado en vivo, ver docs/PROGRESS.md M6-P1-a) — el alias
    // "-latest" evita tener que actualizar esto cada vez que Google
    // retira un modelo específico.
    const model = process.env.GEMINI_MODEL || "gemini-flash-latest";

    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `${DOCUMENT_EXTRACTOR_SYSTEM_PROMPT}\n\nArchivo: ${body.fileName} (${body.mimeType})${
          body.documentText
            ? `\n\nContenido del documento:\n${body.documentText}`
            : "\n\nEl documento se adjunta como archivo — léelo directamente."
        }`,
      },
    ];
    if (body.fileBase64) {
      parts.push({ inlineData: { mimeType: body.mimeType, data: body.fileBase64 } });
    }

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: JSON_RESPONSE_SCHEMA,
      },
    });

    const text = response.text;
    if (!text) {
      return NextResponse.json(
        { error: "empty_response", message: "El modelo no devolvió contenido." },
        { status: 502 },
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "unparseable_response", raw: text },
        { status: 502 },
      );
    }

    return NextResponse.json({ raw: text, parsed });
  } catch (error) {
    console.error("[api/ai/extract-document] Gemini call failed", error);
    return NextResponse.json(
      {
        error: "provider_error",
        message:
          error instanceof Error ? error.message : "Error desconocido llamando a Gemini.",
      },
      { status: 502 },
    );
  }
}
