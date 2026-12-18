/**
 * Promote an existing user to super_admin by email.
 *
 * Usage:
 *   SUPER_ADMIN_EMAIL=you@example.com npm run db:seed:super-admin
 *   npm run db:seed:super-admin -- you@example.com
 */
import { eq } from "drizzle-orm";
import { db } from "~/server/db";
import { users } from "~/server/db/schema";

async function main() {
  const emailArg = process.argv[2]?.trim();
  const email = (emailArg ?? process.env.SUPER_ADMIN_EMAIL ?? "")
    .trim()
    .toLowerCase();

  if (!email) {
    console.error(
      "Provide an email: SUPER_ADMIN_EMAIL=you@example.com npm run db:seed:super-admin",
    );
    process.exit(1);
  }

  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: { id: true, email: true, role: true },
  });

  if (!user) {
    console.error(
      `No user found for ${email}. Sign up at /signup first, then re-run.`,
    );
    process.exit(1);
  }

  if (user.role === "super_admin") {
    console.log(`${email} is already a Super Admin.`);
    process.exit(0);
  }

  await db
    .update(users)
    .set({ role: "super_admin" })
    .where(eq(users.id, user.id));

  console.log(`Promoted ${email} to Super Admin.`);
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
