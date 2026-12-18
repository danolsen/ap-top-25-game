import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import type { ReactNode } from "react";
import { auth } from "~/server/auth";

interface ProtectedPageProps {
  children: (session: Session) => ReactNode;
  redirectTo?: string;
}

export async function ProtectedPage({
  children,
  redirectTo = "/api/auth/signin",
}: ProtectedPageProps) {
  const session = await auth();

  if (!session?.user) {
    redirect(redirectTo);
  }

  return <>{children(session)}</>;
}

