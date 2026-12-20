import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { ThemeToggle } from "~/components/theme/theme-toggle";
import { auth, signOut } from "~/server/auth";
import { canManageRoles } from "~/server/auth/roles";

export interface NavItem {
  label: string;
  href: string;
}

interface NavbarProps {
  appName?: string;
  navItems?: NavItem[];
}

export async function Navbar({
  appName = "AP Top 25",
  navItems = [],
}: NavbarProps) {
  const session = await auth();
  const user = session?.user;
  const showAdmin = user ? canManageRoles(user.role) : false;

  const initials =
    user?.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "U";

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Left: Brand + Navigation Links */}
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold tracking-tight">
            {appName}
          </Link>

          <nav className="hidden items-center gap-4 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
            {showAdmin ? (
              <Link
                href="/admin/users"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Admin
              </Link>
            ) : null}
          </nav>
        </div>

        {/* Right: Theme + Auth State */}
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="relative h-9 w-9 rounded-full p-0"
                  />
                }
              >
                <Avatar className="h-9 w-9">
                  <AvatarImage
                    src={user.image ?? undefined}
                    alt={user.name ?? "User avatar"}
                  />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56">
                {/* Plain header — Base UI GroupLabel requires Menu.Group context
                    that does not compose reliably across this server/client boundary. */}
                <div className="px-2 py-1.5">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user.name ?? "User"}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.username ? `@${user.username}` : user.email}
                    </p>
                  </div>
                </div>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuItem render={<Link href="/dashboard" />}>
                    Dashboard
                  </DropdownMenuItem>

                  {user.username && (
                    <DropdownMenuItem
                      render={<Link href={`/u/${user.username}`} />}
                    >
                      Public Profile
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem render={<Link href="/settings/profile" />}>
                    Profile Settings
                  </DropdownMenuItem>

                  {showAdmin ? (
                    <DropdownMenuItem render={<Link href="/admin/users" />}>
                      Admin
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <form
                  action={async () => {
                    "use server";
                    await signOut({ redirectTo: "/" });
                  }}
                >
                  <button
                    type="submit"
                    className="w-full cursor-pointer px-2 py-1.5 text-left text-sm text-destructive hover:bg-accent rounded-sm"
                  >
                    Sign out
                  </button>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button render={<Link href="/login" />} size="sm">
              Sign in
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

