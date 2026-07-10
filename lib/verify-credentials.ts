import bcrypt from "bcryptjs";
import { findAccountByEmail } from "@/lib/db/repositories/account";

export async function verifyCredentials(email: unknown, password: unknown) {
  if (typeof email !== "string" || typeof password !== "string") {
    return null;
  }

  const account = await findAccountByEmail(email);
  if (!account) {
    return null;
  }

  const valid = await bcrypt.compare(password, account.passwordHash);
  if (!valid) {
    return null;
  }

  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
  };
}
