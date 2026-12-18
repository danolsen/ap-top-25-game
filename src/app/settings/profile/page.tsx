import { ProtectedPage } from "~/components/layout/ProtectedPage";
import { ProfileForm } from "~/components/profile/ProfileForm";
import { api } from "~/trpc/server";

export default function ProfileSettingsPage() {
  return (
    <ProtectedPage>
      {async () => {
        const user = await api.user.getMe();
        return (
          <main className="container mx-auto px-4 py-10">
            <ProfileForm initialData={user} />
          </main>
        );
      }}
    </ProtectedPage>
  );
}

