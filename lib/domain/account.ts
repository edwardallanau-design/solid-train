import type { Role } from "@/lib/auth.config";
import { canManageRole, manageableRolesFor } from "@/lib/account-visibility";
import {
  AccountEmailExistsError,
  AccountInvalidRoleError,
  AccountInvalidTimezoneError,
  AccountPasswordTooShortError,
  ForbiddenError,
} from "@/lib/errors";
import {
  createAccount,
  findAccountByEmail,
  listAccountsByRoles,
  updateAccountPassword,
} from "@/lib/db/repositories/account";
import { hashPassword } from "@/lib/password";

const MIN_PASSWORD_LENGTH = 8;
const ROLES: Role[] = ["OWNER", "MANAGER", "STAFF"];

export function assertValidPassword(password: string) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AccountPasswordTooShortError();
  }
}

export function assertValidTimezone(timezone: string) {
  if (!Intl.supportedValuesOf("timeZone").includes(timezone)) {
    throw new AccountInvalidTimezoneError();
  }
}

function assertValidRole(role: string): asserts role is Role {
  if (!ROLES.includes(role as Role)) {
    throw new AccountInvalidRoleError();
  }
}

export async function createManagedAccount(
  actorRole: Role,
  input: { name: string; email: string; password: string; role: string; timezone: string },
) {
  assertValidRole(input.role);
  if (!canManageRole(actorRole, input.role)) {
    throw new ForbiddenError("You do not have access to this operation.");
  }

  assertValidPassword(input.password);
  assertValidTimezone(input.timezone);

  const existing = await findAccountByEmail(input.email);
  if (existing) {
    throw new AccountEmailExistsError();
  }

  const passwordHash = await hashPassword(input.password);

  return createAccount({
    name: input.name,
    email: input.email,
    role: input.role,
    timezone: input.timezone,
    passwordHash,
  });
}

export function listManageableAccounts(actorRole: Role) {
  return listAccountsByRoles(manageableRolesFor(actorRole));
}

export async function resetManagedAccountPassword(
  actorRole: Role,
  targetAccount: { id: string; role: Role },
  newPassword: string,
) {
  if (!canManageRole(actorRole, targetAccount.role)) {
    throw new ForbiddenError("You do not have access to this operation.");
  }

  assertValidPassword(newPassword);

  const passwordHash = await hashPassword(newPassword);
  return updateAccountPassword(targetAccount.id, passwordHash);
}
