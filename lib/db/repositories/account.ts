import { prisma } from "@/lib/db/client";
import type { Role } from "@/lib/auth.config";

export function findAccountByEmail(email: string) {
  return prisma.account.findUnique({ where: { email } });
}

export function findAccountById(id: string) {
  return prisma.account.findUnique({ where: { id } });
}

export function createAccount(data: {
  name: string;
  email: string;
  role: Role;
  timezone: string;
  passwordHash: string;
}) {
  return prisma.account.create({ data });
}

export function listAccountsByRoles(roles: Role[]) {
  return prisma.account.findMany({
    where: { role: { in: roles } },
    orderBy: { name: "asc" },
  });
}

export function updateAccountPassword(id: string, passwordHash: string) {
  return prisma.account.update({ where: { id }, data: { passwordHash } });
}
