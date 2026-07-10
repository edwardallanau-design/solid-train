import Link from "next/link";
import { requireRole } from "@/lib/authz";
import { LogoutButton } from "@/app/logout-button";

export default async function ManagerPage() {
  const session = await requireRole("MANAGER");

  return (
    <div className="flex flex-1 flex-col gap-4 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Manager</h1>
        <LogoutButton />
      </div>
      <p>Signed in as {session?.user?.name}.</p>
      <Link href="/accounts" className="underline">
        Manage accounts
      </Link>
    </div>
  );
}
