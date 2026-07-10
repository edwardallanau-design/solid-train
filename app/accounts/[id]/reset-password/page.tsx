import { notFound } from "next/navigation";
import { requireRole } from "@/lib/authz";
import { findAccountById } from "@/lib/db/repositories/account";
import { canManageRole } from "@/lib/account-visibility";
import { ResetPasswordForm } from "@/app/accounts/[id]/reset-password/reset-password-form";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireRole("OWNER", "MANAGER");

  const account = await findAccountById(id);
  if (!account || !canManageRole(session.user.role, account.role)) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="text-xl font-semibold">Reset password for {account.name}</h1>
      <ResetPasswordForm accountId={account.id} />
    </div>
  );
}
