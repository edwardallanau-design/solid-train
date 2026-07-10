import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { findAccountByEmail } from "@/lib/db/repositories/account";

describe("account repository", () => {
  const email = "repo-test@example.com";

  beforeAll(async () => {
    await prisma.account.create({
      data: {
        name: "Repo Test",
        email,
        role: "STAFF",
        timezone: "UTC",
        passwordHash: "hash",
      },
    });
  });

  afterAll(async () => {
    await prisma.account.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("finds an account by email", async () => {
    const found = await findAccountByEmail(email);
    expect(found?.email).toBe(email);
    expect(found?.role).toBe("STAFF");
  });

  it("returns null for an email with no account", async () => {
    const found = await findAccountByEmail("no-such-account@example.com");
    expect(found).toBeNull();
  });
});
