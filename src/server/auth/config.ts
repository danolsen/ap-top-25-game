import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { type DefaultSession, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

import { type UserRole, userRoleSchema } from "~/server/auth/roles";
import { db } from "~/server/db";
import {
  accounts,
  sessions,
  users,
  verificationTokens,
} from "~/server/db/schema";

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      username: string | null;
      role: UserRole;
    } & DefaultSession["user"];
  }

  interface User {
    username?: string | null;
    role?: UserRole;
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function parseRole(value: unknown): UserRole {
  const parsed = userRoleSchema.safeParse(value);
  return parsed.success ? parsed.data : "user";
}

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * Credentials auth requires JWT sessions (database sessions are not supported).
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authConfig = {
  providers: [
    Credentials({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const user = await db.query.users.findFirst({
          where: eq(users.email, email),
        });

        if (!user?.passwordHash) {
          return null;
        }

        const valid = await compare(parsed.data.password, user.passwordHash);
        if (!valid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          username: user.username,
          role: user.role,
        };
      },
    }),
  ],
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt: async ({ token, user, trigger }) => {
      if (user) {
        token.sub = user.id;
        token.username = user.username ?? null;
        token.role = user.role ?? "user";
        return token;
      }

      // Refresh role/username from DB only when the client explicitly updates
      // the session. Authorization still re-checks role in superAdminProcedure.
      if (trigger === "update" && token.sub) {
        const dbUser = await db.query.users.findFirst({
          where: eq(users.id, token.sub),
          columns: {
            role: true,
            username: true,
          },
        });

        if (dbUser) {
          token.role = dbUser.role;
          token.username = dbUser.username ?? null;
        }
      }

      return token;
    },
    session: ({ session, token }) => {
      const username =
        typeof token.username === "string" ? token.username : null;

      return {
        ...session,
        user: {
          ...session.user,
          id: token.sub!,
          username,
          role: parseRole(token.role),
        },
      };
    },
  },
} satisfies NextAuthConfig;
