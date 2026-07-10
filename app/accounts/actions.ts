"use server";

import { requireRole } from "@/lib/authz";
import { withActionHandler } from "@/lib/actions";
import { createManagedAccount, resetManagedAccountPassword } from "@/lib/domain/account";
import { findAccountById } from "@/lib/db/repositories/account";
import { NotFoundError } from "@/lib/errors";

export const createAccount = withActionHandler("createAccount", async (formData: FormData) => {
  const session = await requireRole("OWNER", "MANAGER");

  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "");
  const timezone = String(formData.get("timezone") ?? "");

  const account = await createManagedAccount(session.user.role, {
    name,
    email,
    password,
    role,
    timezone,
  });

  return { id: account.id };
});

export const resetPassword = withActionHandler("resetPassword", async (formData: FormData) => {
  const session = await requireRole("OWNER", "MANAGER");

  const accountId = String(formData.get("accountId") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  const target = await findAccountById(accountId);
  if (!target) {
    throw new NotFoundError("Account not found.");
  }

  await resetManagedAccountPassword(session.user.role, target, newPassword);

  return null;
});
