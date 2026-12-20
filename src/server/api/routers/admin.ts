import { TRPCError } from "@trpc/server";
import { desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { createTRPCRouter, superAdminProcedure } from "~/server/api/trpc";
import {
  escapeLikePattern,
  userRoleSchema,
  wouldRemoveLastSuperAdmin,
} from "~/server/auth/roles";
import { users } from "~/server/db/schema";

const LIST_USERS_MAX = 200;

export const adminRouter = createTRPCRouter({
  listUsers: superAdminProcedure
    .input(
      z
        .object({
          search: z.string().trim().max(100).optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const search = input?.search?.trim();
      const pattern = search ? `%${escapeLikePattern(search)}%` : undefined;

      const where = pattern
        ? or(
            ilike(users.email, pattern),
            ilike(users.name, pattern),
            ilike(users.username, pattern),
          )
        : undefined;

      return ctx.db.query.users.findMany({
        ...(where ? { where } : {}),
        columns: {
          id: true,
          name: true,
          email: true,
          username: true,
          role: true,
        },
        orderBy: [desc(users.createdAt)],
        limit: LIST_USERS_MAX,
      });
    }),

  updateUserRole: superAdminProcedure
    .input(
      z.object({
        userId: z.string().min(1),
        role: userRoleSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction(async (tx) => {
        const [target] = await tx
          .select({
            id: users.id,
            role: users.role,
          })
          .from(users)
          .where(eq(users.id, input.userId))
          .for("update");

        if (!target) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "User not found.",
          });
        }

        if (target.role === "super_admin" && input.role !== "super_admin") {
          // Lock all super-admin rows so concurrent demotions cannot race.
          const superAdmins = await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.role, "super_admin"))
            .for("update");

          if (
            wouldRemoveLastSuperAdmin(
              target.role,
              input.role,
              superAdmins.length,
            )
          ) {
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "Cannot demote the last Super Admin.",
            });
          }
        }

        const [updated] = await tx
          .update(users)
          .set({ role: input.role })
          .where(eq(users.id, input.userId))
          .returning({
            id: users.id,
            name: users.name,
            email: users.email,
            username: users.username,
            role: users.role,
          });

        return updated;
      });
    }),
});
