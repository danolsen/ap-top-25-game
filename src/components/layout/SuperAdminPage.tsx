import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import type { ReactNode } from "react";
import { canManageRoles } from "~/server/auth/roles";
import { auth } from "~/server/auth";

interface SuperAdminPageProps {
  children: (session: Session) => ReactNode;
}

export async function SuperAdminPage({ children }: SuperAdminPageProps) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (!canManageRoles(session.user.role)) {
    redirect("/");
  }

  return <>{children(session)}</>;
}
