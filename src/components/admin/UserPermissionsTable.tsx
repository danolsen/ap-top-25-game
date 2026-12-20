"use client";

import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ROLE_LABELS,
  USER_ROLES,
  userRoleSchema,
} from "~/server/auth/roles";
import { api } from "~/trpc/react";

const SELECT_CLASS =
  "h-9 w-full max-w-[160px] rounded-md border border-input bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

export function UserPermissionsTable({
  currentUserId,
}: {
  currentUserId: string;
}) {
  const searchFieldId = useId();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const utils = api.useUtils();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const usersQuery = api.admin.listUsers.useQuery(
    debouncedSearch ? { search: debouncedSearch } : undefined,
  );

  const updateRole = api.admin.updateUserRole.useMutation({
    onSuccess: async (updated) => {
      if (!updated) {
        toast.error("Role update failed.");
        return;
      }
      toast.success(
        `Updated ${updated.email} to ${ROLE_LABELS[updated.role]}`,
      );
      await utils.admin.listUsers.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const users = usersQuery.data ?? [];
  const showInitialLoading = usersQuery.isLoading && !usersQuery.data;
  const pendingUserId = updateRole.isPending
    ? updateRole.variables?.userId
    : undefined;

  let statusMessage = "";
  if (showInitialLoading) {
    statusMessage = "Loading users…";
  } else if (usersQuery.isError) {
    statusMessage = usersQuery.error.message;
  } else if (usersQuery.isFetching) {
    statusMessage = "Updating results…";
  } else if (users.length === 0) {
    statusMessage = "No users found.";
  }

  return (
    <div className="space-y-4">
      <div className="max-w-md space-y-2">
        <Label htmlFor={searchFieldId}>Search users</Label>
        <Input
          id={searchFieldId}
          type="search"
          placeholder="Email, name, or username"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div
        role={usersQuery.isError ? "alert" : "status"}
        aria-live="polite"
        className={
          usersQuery.isError
            ? "rounded-md border border-destructive/40 p-3 text-sm text-destructive"
            : statusMessage
              ? "text-sm text-muted-foreground"
              : "sr-only"
        }
      >
        {statusMessage}
      </div>

      {!showInitialLoading && !usersQuery.isError && users.length > 0 ? (
        <div className="overflow-x-auto rounded-md border">
          <table
            className="w-full min-w-[640px] text-left text-sm"
            aria-labelledby="admin-users-heading"
          >
            <caption className="sr-only">User permissions</caption>
            <thead className="border-b bg-muted/40">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Name
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Email
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Username
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Role
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isUpdating = pendingUserId === user.id;
                return (
                  <tr key={user.id} className="border-b last:border-b-0">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span>{user.name ?? "—"}</span>
                        {user.id === currentUserId ? (
                          <Badge variant="outline">You</Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {user.email}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {user.username ? `@${user.username}` : "—"}
                    </td>
                    <td className="px-3 py-2">
                      <select
                        className={SELECT_CLASS}
                        value={user.role}
                        disabled={isUpdating}
                        aria-busy={isUpdating}
                        aria-label={`Role for ${user.email}`}
                        onChange={(e) => {
                          const parsed = userRoleSchema.safeParse(
                            e.target.value,
                          );
                          if (!parsed.success) {
                            return;
                          }
                          updateRole.mutate({
                            userId: user.id,
                            role: parsed.data,
                          });
                        }}
                      >
                        {USER_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
