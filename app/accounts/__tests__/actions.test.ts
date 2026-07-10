import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/client";

const mockAuth = vi.fn();
vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

const { createAccount, resetPassword } = await import("@/app/accounts/actions");

function sessionFor(role: "OWNER" | "MANAGER" | "STAFF", id = "actor-id") {
  return { user: { id, name: "Actor", email: "actor@example.com", role } };
}

describe("createAccount Server Action", () => {
  const email = "action-test-staff@example.com";

  afterEach(() => {
    mockAuth.mockReset();
  });

  afterAll(async () => {
    await prisma.account.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("rejects when there is no session (FORBIDDEN)", async () => {
    mockAuth.mockResolvedValue(null);

    const formData = new FormData();
    formData.set("name", "Nope");
    formData.set("email", email);
    formData.set("password", "password123");
    formData.set("role", "STAFF");
    formData.set("timezone", "America/New_York");

    const result = await createAccount(formData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("FORBIDDEN");
    }
  });

  it("rejects a Staff session (FORBIDDEN), server-enforced at the action boundary", async () => {
    mockAuth.mockResolvedValue(sessionFor("STAFF"));

    const formData = new FormData();
    formData.set("name", "Nope");
    formData.set("email", email);
    formData.set("password", "password123");
    formData.set("role", "STAFF");
    formData.set("timezone", "America/New_York");

    const result = await createAccount(formData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("FORBIDDEN");
    }
  });

  it("succeeds for an Owner session creating a Staff account", async () => {
    mockAuth.mockResolvedValue(sessionFor("OWNER"));

    const formData = new FormData();
    formData.set("name", "New Staff");
    formData.set("email", email);
    formData.set("password", "password123");
    formData.set("role", "STAFF");
    formData.set("timezone", "America/New_York");

    const result = await createAccount(formData);
    expect(result.success).toBe(true);
  });
});

describe("resetPassword Server Action", () => {
  const email = "action-test-reset@example.com";
  let accountId: string;

  beforeAll(async () => {
    const account = await prisma.account.create({
      data: {
        name: "Reset Target",
        email,
        role: "STAFF",
        timezone: "America/New_York",
        passwordHash: "old-hash",
      },
    });
    accountId = account.id;
  });

  afterEach(() => {
    mockAuth.mockReset();
  });

  afterAll(async () => {
    await prisma.account.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("rejects a Staff session (FORBIDDEN), server-enforced at the action boundary", async () => {
    mockAuth.mockResolvedValue(sessionFor("STAFF"));

    const formData = new FormData();
    formData.set("accountId", accountId);
    formData.set("newPassword", "newpassword1");

    const result = await resetPassword(formData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("FORBIDDEN");
    }
  });

  it("rejects an unknown account id with NOT_FOUND", async () => {
    mockAuth.mockResolvedValue(sessionFor("OWNER"));

    const formData = new FormData();
    formData.set("accountId", "does-not-exist");
    formData.set("newPassword", "newpassword1");

    const result = await resetPassword(formData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("NOT_FOUND");
    }
  });

  it("succeeds for an Owner session resetting a Staff account's password", async () => {
    mockAuth.mockResolvedValue(sessionFor("OWNER"));

    const formData = new FormData();
    formData.set("accountId", accountId);
    formData.set("newPassword", "newpassword1");

    const result = await resetPassword(formData);
    expect(result.success).toBe(true);
  });
});
