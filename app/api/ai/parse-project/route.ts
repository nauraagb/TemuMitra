import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { parseProjectInputSchema } from "@/lib/validation/ai";
import { checkOrgRateLimit } from "@/lib/ai/rate-limiter";
import {
  AIOutputValidationError,
  parseProjectDescription,
} from "@/lib/ai/project-parser";
import {
  AIProviderError,
  AIRateLimitError,
  AITimeoutError,
} from "@/lib/ai/gemini";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Kamu harus login terlebih dahulu.",
        },
      },
      { status: 401 }
    );
  }

  const rateLimit = checkOrgRateLimit(session.user.organizationId);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: `Terlalu banyak permintaan parsing AI. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INVALID_JSON",
          message: "Format JSON tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  const parsedInput = parseProjectInputSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsedInput.error.issues[0]?.message ||
            "Input deskripsi proyek tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const preview = await parseProjectDescription(parsedInput.data.text);

    return NextResponse.json(
      {
        success: true,
        data: {
          previewOnly: true,
          ...preview,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof AIOutputValidationError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNPROCESSABLE_AI_OUTPUT",
            message: error.message,
          },
        },
        { status: 422 }
      );
    }

    if (error instanceof AITimeoutError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "AI_TIMEOUT",
            message: error.message,
          },
        },
        { status: 504 }
      );
    }

    if (error instanceof AIRateLimitError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "AI_RATE_LIMITED",
            message: error.message,
          },
        },
        { status: 429 }
      );
    }

    if (error instanceof AIProviderError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "AI_PROVIDER_ERROR",
            message: error.message,
          },
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal memproses deskripsi proyek dengan AI.",
        },
      },
      { status: 500 }
    );
  }
}
