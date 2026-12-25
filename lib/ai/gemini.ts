import { GoogleGenAI, type Schema } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_TIMEOUT_MS = 15_000;

export class AITimeoutError extends Error {
  constructor(message = "Permintaan ke layanan AI melebihi batas waktu.") {
    super(message);
    this.name = "AITimeoutError";
  }
}

export class AIRateLimitError extends Error {
  constructor(
    message = "Layanan AI sedang sibuk (batas kuota tercapai). Silakan coba lagi nanti."
  ) {
    super(message);
    this.name = "AIRateLimitError";
  }
}

export class AIProviderError extends Error {
  constructor(
    message = "Layanan AI sedang tidak tersedia. Silakan isi form secara manual atau coba lagi nanti."
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}

export type GenerateStructuredJsonParams = {
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Schema;
  timeoutMs?: number;
  model?: string;
};

function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; code?: number | string; message?: string };
  if (err.status === 429 || err.code === 429 || err.code === "RESOURCE_EXHAUSTED") {
    return true;
  }
  const msg = (err.message ?? "").toLowerCase();
  return msg.includes("429") || msg.includes("resource_exhausted") || msg.includes("quota");
}

/**
 * Memanggil Gemini API di sisi server dengan structured JSON output dan timeout.
 * API key hanya dibaca dari environment server (GEMINI_API_KEY).
 */
export async function generateStructuredJson(
  params: GenerateStructuredJsonParams
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AIProviderError(
      "Konfigurasi layanan AI belum tersedia di server."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const timeoutMs = params.timeoutMs ?? DEFAULT_GEMINI_TIMEOUT_MS;
  const model = params.model ?? process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL;

  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new AITimeoutError());
    }, timeoutMs);
  });

  try {
    const apiPromise = ai.models.generateContent({
      model,
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: "application/json",
        responseSchema: params.responseSchema,
        temperature: 0.1,
      },
    });

    const response = await Promise.race([apiPromise, timeoutPromise]);
    const text = response.text;

    if (!text || typeof text !== "string") {
      throw new AIProviderError("Layanan AI mengembalikan respons kosong.");
    }

    return text;
  } catch (error) {
    if (
      error instanceof AITimeoutError ||
      error instanceof AIRateLimitError ||
      error instanceof AIProviderError
    ) {
      throw error;
    }

    if (isRateLimitError(error)) {
      throw new AIRateLimitError();
    }

    throw new AIProviderError();
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}
