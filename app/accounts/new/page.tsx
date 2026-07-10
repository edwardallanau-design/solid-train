import { requireRole } from "@/lib/authz";
import { manageableRolesFor } from "@/lib/account-visibility";
import { NewAccountForm } from "@/app/accounts/new/new-account-form";

export default async function NewAccountPage() {
  const session = await requireRole("OWNER", "MANAGER");
  const roles = manageableRolesFor(session.user.role);

  return (
    <div className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="text-xl font-semibold">New account</h1>
      <NewAccountForm roles={roles} />
    </div>
  );
}
