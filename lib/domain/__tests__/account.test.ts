import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import {
  createManagedAccount,
  listManageableAccounts,
  resetManagedAccountPassword,
} from "@/lib/domain/account";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "@/lib/errors";

describe("createManagedAccount", () => {
  const prefix = "create-account-test";
  const emails = [
    `${prefix}-manager@example.com`,
    `${prefix}-staff@example.com`,
    `${prefix}-dup@example.com`,
  ];

  afterAll(async () => {
    await prisma.account.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
  });

  it("lets an Owner create a Manager account (AC-1)", async () => {
    const account = await createManagedAccount("OWNER", {
      name: "New Manager",
      email: emails[0],
      password: "password123",
      role: "MANAGER",
      timezone: "America/New_York",
    });
    expect(account.role).toBe("MANAGER");
  });

  it("lets a Manager create a Staff account (AC-2)", async () => {
    const account = await createManagedAccount("MANAGER", {
      name: "New Staff",
      email: emails[1],
      password: "password123",
      role: "STAFF",
      timezone: "America/New_York",
    });
    expect(account.role).toBe("STAFF");
  });

  it("rejects a Manager creating an Owner or Manager account (AC-2)", async () => {
    await expect(
      createManagedAccount("MANAGER", {
        name: "Nope",
        email: "should-not-exist@example.com",
        password: "password123",
        role: "MANAGER",
        timezone: "America/New_York",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects an Owner creating another Owner account (AC-1)", async () => {
    await expect(
      createManagedAccount("OWNER", {
        name: "Nope",
        email: "should-not-exist-2@example.com",
        password: "password123",
        role: "OWNER",
        timezone: "America/New_York",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects Staff creating any account (AC-3)", async () => {
    await expect(
      createManagedAccount("STAFF", {
        name: "Nope",
        email: "should-not-exist-3@example.com",
        password: "password123",
        role: "STAFF",
        timezone: "America/New_York",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects a duplicate email with CONFLICT, globally across roles", async () => {
    await createManagedAccount("OWNER", {
      name: "First",
      email: emails[2],
      password: "password123",
      role: "STAFF",
      timezone: "America/New_York",
    });

    await expect(
      createManagedAccount("OWNER", {
        name: "Second",
        email: emails[2],
        password: "password123",
        role: "MANAGER",
        timezone: "America/New_York",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("rejects a password shorter than 8 characters", async () => {
    await expect(
      createManagedAccount("OWNER", {
        name: "Short Pw",
        email: "short-pw@example.com",
        password: "short",
        role: "STAFF",
        timezone: "America/New_York",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects an invalid IANA timezone", async () => {
    await expect(
      createManagedAccount("OWNER", {
        name: "Bad Tz",
        email: "bad-tz@example.com",
        password: "password123",
        role: "STAFF",
        timezone: "Not/AZone",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("hashes the password so it is not stored in plaintext", async () => {
    const account = await prisma.account.findUniqueOrThrow({ where: { email: emails[0] } });
    expect(account.passwordHash).not.toBe("password123");
    await expect(bcrypt.compare("password123", account.passwordHash)).resolves.toBe(true);
  });
});

describe("listManageableAccounts", () => {
  const prefix = "list-account-test";
  const emails = {
    owner: `${prefix}-owner@example.com`,
    manager: `${prefix}-manager@example.com`,
    staff: `${prefix}-staff@example.com`,
  };

  beforeAll(async () => {
    await prisma.account.createMany({
      data: [
        { name: "O", email: emails.owner, role: "OWNER", timezone: "America/New_York", passwordHash: "x" },
        { name: "M", email: emails.manager, role: "MANAGER", timezone: "America/New_York", passwordHash: "x" },
        { name: "S", email: emails.staff, role: "STAFF", timezone: "America/New_York", passwordHash: "x" },
      ],
    });
  });

  afterAll(async () => {
    await prisma.account.deleteMany({ where: { email: { in: Object.values(emails) } } });
    await prisma.$disconnect();
  });

  it("shows an Owner Manager + Staff accounts, excluding other Owners (AC-7)", async () => {
    const accounts = await listManageableAccounts("OWNER");
    const listedEmails = accounts.map((a) => a.email);
    expect(listedEmails).toContain(emails.manager);
    expect(listedEmails).toContain(emails.staff);
    expect(listedEmails).not.toContain(emails.owner);
  });

  it("shows a Manager only Staff accounts (AC-7)", async () => {
    const accounts = await listManageableAccounts("MANAGER");
    const listedEmails = accounts.map((a) => a.email);
    expect(listedEmails).toContain(emails.staff);
    expect(listedEmails).not.toContain(emails.manager);
    expect(listedEmails).not.toContain(emails.owner);
  });

  it("shows Staff no accounts", async () => {
    const accounts = await listManageableAccounts("STAFF");
    expect(accounts).toEqual([]);
  });
});

describe("resetManagedAccountPassword", () => {
  const prefix = "reset-pw-test";
  const emails = {
    manager: `${prefix}-manager@example.com`,
    staff: `${prefix}-staff@example.com`,
  };
  let managerId: string;
  let staffId: string;

  beforeAll(async () => {
    const manager = await prisma.account.create({
      data: {
        name: "M",
        email: emails.manager,
        role: "MANAGER",
        timezone: "America/New_York",
        passwordHash: "old-hash",
      },
    });
    const staff = await prisma.account.create({
      data: {
        name: "S",
        email: emails.staff,
        role: "STAFF",
        timezone: "America/New_York",
        passwordHash: "old-hash",
      },
    });
    managerId = manager.id;
    staffId = staff.id;
  });

  afterAll(async () => {
    await prisma.account.deleteMany({ where: { email: { in: Object.values(emails) } } });
    await prisma.$disconnect();
  });

  it("lets an Owner reset a Manager's password (AC-6)", async () => {
    await resetManagedAccountPassword("OWNER", { id: managerId, role: "MANAGER" }, "newpassword1");
    const updated = await prisma.account.findUniqueOrThrow({ where: { id: managerId } });
    await expect(bcrypt.compare("newpassword1", updated.passwordHash)).resolves.toBe(true);
  });

  it("lets a Manager reset a Staff account's password (AC-6)", async () => {
    await resetManagedAccountPassword("MANAGER", { id: staffId, role: "STAFF" }, "newpassword2");
    const updated = await prisma.account.findUniqueOrThrow({ where: { id: staffId } });
    await expect(bcrypt.compare("newpassword2", updated.passwordHash)).resolves.toBe(true);
  });

  it("rejects a Manager resetting another Manager's password (AC-6)", async () => {
    await expect(
      resetManagedAccountPassword("MANAGER", { id: managerId, role: "MANAGER" }, "newpassword3"),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects a password shorter than 8 characters", async () => {
    await expect(
      resetManagedAccountPassword("OWNER", { id: staffId, role: "STAFF" }, "short"),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
