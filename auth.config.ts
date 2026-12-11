import type { NextAuthConfig } from "next-auth";

export default {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    session({ session, token }) {
      session.user = {
        ...session.user,
        email: token.email,
        role: token.role,
        isAdmin: token.isAdmin === true,
        image: (token.picture as string) ?? null,
      } as typeof session.user;
      return session;
    },
  },
} satisfies NextAuthConfig;
