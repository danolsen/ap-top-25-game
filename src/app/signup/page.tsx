import { SignupForm } from "~/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <main className="container mx-auto flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            Create account
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign up with email and password to start guessing.
          </p>
        </div>
        <SignupForm />
      </div>
    </main>
  );
}
