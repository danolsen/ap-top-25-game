import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { users } from "~/server/db/schema";
import {
  deleteR2Object,
  getUploadPresignedUrl,
} from "~/server/storage/r2";

const ALLOWED_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export const storageRouter = createTRPCRouter({
  /**
   * Step 1 of avatar upload:
   * Validates file metadata and returns a short-lived R2 presigned PUT URL.
   */
  createAvatarUploadUrl: protectedProcedure
    .input(
      z.object({
        contentType: z.enum(ALLOWED_AVATAR_TYPES, {
          errorMap: () => ({
            message: "Only JPEG, PNG, WebP, or GIF images are allowed.",
          }),
        }),
        fileSize: z
          .number()
          .int()
          .positive()
          .max(MAX_AVATAR_BYTES, "Avatar must be smaller than 5 MB"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const ext = input.contentType.split("/")[1] ?? "jpg";
      const key = `avatars/${ctx.session.user.id}/${crypto.randomUUID()}.${ext}`;

      const { uploadUrl, publicUrl } = await getUploadPresignedUrl({
        key,
        contentType: input.contentType,
        expiresIn: 300,
      });

      return {
        uploadUrl,
        key,
        publicUrl,
      };
    }),

  /**
   * Step 2 of avatar upload:
   * Called after the client finishes PUTting the file to `uploadUrl`.
   * Updates the user's `image` + `avatarKey` and deletes their old R2 avatar.
   */
  confirmAvatarUpload: protectedProcedure
    .input(
      z.object({
        key: z.string().min(1),
        publicUrl: z.string().url(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Prevent users from attaching keys outside their own folder
      if (!input.key.startsWith(`avatars/${userId}/`)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Invalid storage key for this user.",
        });
      }

      const existingUser = await ctx.db.query.users.findFirst({
        where: eq(users.id, userId),
        columns: { avatarKey: true },
      });

      // Update user record with new avatar
      const [updated] = await ctx.db
        .update(users)
        .set({
          image: input.publicUrl,
          avatarKey: input.key,
        })
        .where(eq(users.id, userId))
        .returning({
          id: users.id,
          image: users.image,
          avatarKey: users.avatarKey,
        });

      // Clean up old avatar in R2 if one existed
      if (existingUser?.avatarKey && existingUser.avatarKey !== input.key) {
        await deleteR2Object(existingUser.avatarKey).catch((err) => {
          console.error("[R2 Cleanup Error]:", err);
        });
      }

      return updated;
    }),
});

