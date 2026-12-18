import Link from "next/link";
import { Button } from "~/components/ui/button";
import { auth } from "~/server/auth";

export default async function HomePage() {
  const session = await auth();

  return (
    <main className="container mx-auto flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 text-center">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Welcome to AP Top 25
        </h1>

        <p className="text-lg text-muted-foreground">
          Guess the weekly AP Top 25 for NCAA football and men&apos;s and
          women&apos;s basketball.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          {session?.user ? (
            <>
              <Button render={<Link href="/dashboard" />} size="lg">
                Go to Dashboard
              </Button>
              <Button
                render={<Link href="/settings/profile" />}
                variant="outline"
                size="lg"
              >
                Profile Settings
              </Button>
            </>
          ) : (
            <Button render={<Link href="/signup" />} size="lg">
              Get Started
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
