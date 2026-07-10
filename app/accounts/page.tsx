import Link from "next/link";
import { requireRole } from "@/lib/authz";
import { listManageableAccounts } from "@/lib/domain/account";
import { LogoutButton } from "@/app/logout-button";

export default async function AccountsPage() {
  const session = await requireRole("OWNER", "MANAGER");
  const accounts = await listManageableAccounts(session.user.role);

  return (
    <div className="flex flex-1 flex-col gap-4 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Accounts</h1>
        <div className="flex items-center gap-4">
          <Link
            href="/accounts/new"
            className="rounded bg-foreground px-4 py-2 text-background"
          >
            New account
          </Link>
          <LogoutButton />
        </div>
      </div>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-300 dark:border-zinc-700">
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Role</th>
            <th className="py-2">Timezone</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.id} className="border-b border-zinc-200 dark:border-zinc-800">
              <td className="py-2">{account.name}</td>
              <td className="py-2">{account.email}</td>
              <td className="py-2">{account.role}</td>
              <td className="py-2">{account.timezone}</td>
              <td className="py-2 text-right">
                <Link
                  href={`/accounts/${account.id}/reset-password`}
                  className="text-sm underline"
                >
                  Reset password
                </Link>
              </td>
            </tr>
          ))}
          {accounts.length === 0 && (
            <tr>
              <td colSpan={5} className="py-4 text-zinc-500">
                No accounts yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
