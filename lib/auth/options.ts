import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db/prisma";

export const isGoogleOAuthConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },

  providers: [
    ...(isGoogleOAuthConfigured
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          }),
        ]
      : []),

    CredentialsProvider({
      name: "Credentials",

      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email.toLowerCase().trim(),
          },
          include: {
            organization: true,
          },
        });

        if (!user?.organization || !user.passwordHash) {
          return null;
        }

        const passwordValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );

        if (!passwordValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          organizationId: user.organization.id,
          organizationName: user.organization.name,
        };
      },
    }),
  ],

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        const email = user.email?.toLowerCase().trim();
        if (!email) {
          return false;
        }

        try {
          await prisma.user.upsert({
            where: { email },
            update: {},
            create: {
              email,
              passwordHash: null,
            },
          });
        } catch {
          return "/login?error=OAuthSignin";
        }
      }

      return true;
    },

    async jwt({ token, user, account, trigger }) {
      if (account?.provider === "google") {
        const email = (user?.email ?? token.email)?.toLowerCase().trim();
        if (email) {
          const dbUser = await prisma.user.findUnique({
            where: { email },
            include: { organization: true },
          });

          if (dbUser) {
            token.sub = dbUser.id;
            token.email = dbUser.email;
            token.organizationId = dbUser.organization?.id ?? "";
            token.organizationName = dbUser.organization?.name ?? "";
          }
        }
        return token;
      }

      if (user) {
        token.organizationId = user.organizationId ?? "";
        token.organizationName = user.organizationName ?? "";
      }

      // Sinkronisasi otomatis setelah user Google menyelesaikan /onboarding
      if ((!token.organizationId || trigger === "update") && token.sub) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
          include: { organization: true },
        });
        if (dbUser?.organization) {
          token.organizationId = dbUser.organization.id;
          token.organizationName = dbUser.organization.name;
        }
      }

      return token;
    },

    async session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.organizationId = token.organizationId ?? "";
      session.user.organizationName = token.organizationName ?? "";

      return session;
    },
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },
};
