import { prisma } from "@/lib/db/client";

export function findAccountByEmail(email: string) {
  return prisma.account.findUnique({ where: { email } });
}
