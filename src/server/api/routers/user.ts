import { TRPCError } from "@trpc/server";
import { hash } from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "~/server/api/trpc";
import { users } from "~/server/db/schema";

const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(32, "Username must be 32 characters or less")
  .regex(
    /^[a-zA-Z0-9_]+$/,
    "Username can only contain letters, numbers, and underscores",
  )
  .transform((val) => val.toLowerCase());

const registerSchema = z.object({
  email: z.string().email().transform((val) => val.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or less"),
  name: z.string().min(1).max(100).optional(),
});

export const userRouter = createTRPCRouter({
  /**
   * Create an email/password account. Client should call NextAuth `signIn` afterward.
   */
  register: publicProcedure
    .input(registerSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.users.findFirst({
        where: eq(users.email, input.email),
        columns: { id: true },
      });

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "An account with that email already exists.",
        });
      }

      const passwordHash = await hash(input.password, 12);

      const [created] = await ctx.db
        .insert(users)
        .values({
          email: input.email,
          name: input.name,
          passwordHash,
        })
        .returning({
          id: users.id,
          email: users.email,
          name: users.name,
        });

      return created;
    }),

  /**
   * Fetch the currently signed-in user's full profile details.
   */
  getMe: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.db.query.users.findFirst({
      where: eq(users.id, ctx.session.user.id),
      columns: {
        id: true,
        name: true,
        email: true,
        username: true,
        bio: true,
        image: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }

    return user;
  }),

  /**
   * Check whether a username is available (useful for live input validation).
   */
  checkUsernameAvailable: publicProcedure
    .input(z.object({ username: usernameSchema }))
    .query(async ({ ctx, input }) => {
      const currentUserId = ctx.session?.user?.id;

      const existing = await ctx.db.query.users.findFirst({
        where: currentUserId
          ? and(
            eq(users.username, input.username),
            ne(users.id, currentUserId),
          )
          : eq(users.username, input.username),
        columns: { id: true },
      });

      return { available: !existing };
    }),

  /**
   * Update the logged-in user's profile fields.
   */
  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100).optional(),
        username: usernameSchema.optional(),
        bio: z.string().max(300, "Bio must be 300 characters or less").optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Ensure username is not taken by another user
      if (input.username) {
        const conflict = await ctx.db.query.users.findFirst({
          where: and(
            eq(users.username, input.username),
            ne(users.id, userId),
          ),
          columns: { id: true },
        });

        if (conflict) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "That username is already taken.",
          });
        }
      }

      const [updated] = await ctx.db
        .update(users)
        .set({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.username !== undefined ? { username: input.username } : {}),
          ...(input.bio !== undefined ? { bio: input.bio } : {}),
        })
        .where(eq(users.id, userId))
        .returning({
          id: users.id,
          name: users.name,
          username: users.username,
          bio: users.bio,
          image: users.image,
        });

      return updated;
    }),

  /**
   * Public profile lookup by username (used for leaderboard links & social profiles).
   * Intentionally excludes private fields like `email` and `avatarKey`.
   */
  getPublicProfile: publicProcedure
    .input(z.object({ username: usernameSchema }))
    .query(async ({ ctx, input }) => {
      const profile = await ctx.db.query.users.findFirst({
        where: eq(users.username, input.username),
        columns: {
          id: true,
          name: true,
          username: true,
          bio: true,
          image: true,
          createdAt: true,
        },
      });

      if (!profile) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Profile not found",
        });
      }

      return profile;
    }),
});

