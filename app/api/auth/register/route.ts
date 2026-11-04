import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { registerSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Request body harus berupa JSON yang valid."},
            { status: 400},
        );
    }

    const parsed = registerSchema.safeParse(body);

    if(!parsed.success){
        return NextResponse.json(
            {
                error: "Data registrasi tidak valid.",
                details: parsed.error.flatten().fieldErrors,
            },
            { status: 400},
        );
    }

    const {
        email,
        password,
        organizationName,
        description,
        city,
        district,
    } = parsed.data;

    const passwordHash = await bcrypt.hash(password, 12);

    try {
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                organization: {
                    create: {
                        name: organizationName,
                        description,
                        city,
                        district,
                    },
                },
            },
            select: {
                id: true,
                email: true,
                organization: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });

        return NextResponse.json(
            {
                message: "Registrasi berhasil!",
                user,
            },
            {status: 201},
        );
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { error: "Email sudah terdaftar "},
                { status: 409},
            );
        }

        console.error("Registration failed");
        return NextResponse.json(
        { error: "Terjadi kesalahan saat registrasi" },
        { status: 500 },
        );
    }
}