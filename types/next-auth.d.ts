import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    organizationId: string;
    organizationName: string;
  }

  interface Session {
    user: {
      id: string;
      organizationId: string;
      organizationName: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    organizationId?: string;
    organizationName?: string;
  }
}

import type { DefaultSession } from "next-auth";