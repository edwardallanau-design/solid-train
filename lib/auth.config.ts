import type { NextAuthConfig } from "next-auth";

export type Role = "OWNER" | "MANAGER" | "STAFF";

export const ROLE_HOME: Record<Role, string> = {
  OWNER: "/owner",
  MANAGER: "/manager",
  STAFF: "/staff",
};

declare module "next-auth" {
  interface User {
    role: Role;
  }
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: Role;
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role: Role;
  }
}

export const authConfig = {
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role as Role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub!;
      session.user.role = token.role;
      return session;
    },
  },
} satisfies NextAuthConfig;
