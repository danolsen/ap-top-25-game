import { UserPermissionsTable } from "~/components/admin/UserPermissionsTable";
import { SuperAdminPage } from "~/components/layout/SuperAdminPage";

export default function AdminUsersPage() {
  return (
    <SuperAdminPage>
      {(session) => (
        <main className="container mx-auto max-w-5xl px-4 py-10">
          <div className="mb-8 space-y-2">
            <h1
              id="admin-users-heading"
              className="text-2xl font-semibold tracking-tight"
            >
              User permissions
            </h1>
            <p className="text-sm text-muted-foreground">
              Assign Member, Admin, or Super Admin roles. Only Super Admins can
              manage permissions.
            </p>
          </div>
          <UserPermissionsTable currentUserId={session.user.id} />
        </main>
      )}
    </SuperAdminPage>
  );
}
