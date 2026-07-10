import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { verifyCredentials } from "@/lib/verify-credentials";

describe("verifyCredentials", () => {
  const email = "owner.verify-test@example.com";
  const password = "correct-horse-battery";

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.account.create({
      data: {
        name: "Test Owner",
        email,
        role: "OWNER",
        timezone: "America/New_York",
        passwordHash,
      },
    });
  });

  afterAll(async () => {
    await prisma.account.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("returns the account for correct credentials", async () => {
    const result = await verifyCredentials(email, password);
    expect(result).not.toBeNull();
    expect(result?.email).toBe(email);
    expect(result?.role).toBe("OWNER");
  });

  it("returns null for a wrong password", async () => {
    const result = await verifyCredentials(email, "wrong-password");
    expect(result).toBeNull();
  });

  it("returns null for a nonexistent email, identically to a wrong password", async () => {
    const result = await verifyCredentials("nobody@example.com", password);
    expect(result).toBeNull();
  });

  it("returns null for non-string input", async () => {
    const result = await verifyCredentials(undefined, undefined);
    expect(result).toBeNull();
  });
});
