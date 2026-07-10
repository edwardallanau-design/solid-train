import "dotenv/config";
import { test, expect } from "@playwright/test";
import bcrypt from "bcryptjs";
import { Client } from "pg";

const email = "e2e-owner@example.com";
const password = "e2e-test-password";

async function withClient<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

test.beforeAll(async () => {
  const passwordHash = await bcrypt.hash(password, 10);
  await withClient(async (client) => {
    await client.query(`DELETE FROM "Account" WHERE email = $1`, [email]);
    await client.query(
      `INSERT INTO "Account" (id, name, email, role, timezone, "passwordHash", "createdAt", "updatedAt")
       VALUES (gen_random_uuid()::text, $1, $2, 'OWNER', 'UTC', $3, now(), now())`,
      ["E2E Owner", email, passwordHash],
    );
  });
});

test.afterAll(async () => {
  await withClient(async (client) => {
    await client.query(`DELETE FROM "Account" WHERE email = $1`, [email]);
  });
});

test("Owner logs in, lands on /owner, logs out, and is redirected back to login", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/owner$/);
  await expect(page.getByText(`Signed in as E2E Owner`)).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/owner");
  await expect(page).toHaveURL(/\/login$/);
});

test("invalid credentials show a generic error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Invalid email or password.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
