import "dotenv/config";
import { prisma } from "../lib/db/client";
import { hashPassword } from "../lib/password";

async function main() {
  const email = process.env.SEED_OWNER_EMAIL;
  const password = process.env.SEED_OWNER_PASSWORD;
  const name = process.env.SEED_OWNER_NAME;
  const timezone = process.env.SEED_OWNER_TIMEZONE;

  if (!email || !password || !name || !timezone) {
    throw new Error(
      "SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD, SEED_OWNER_NAME, and SEED_OWNER_TIMEZONE must all be set.",
    );
  }

  const existing = await prisma.account.findUnique({ where: { email } });
  if (existing) {
    console.log(`Owner account already exists for ${email}, skipping.`);
    return;
  }

  const passwordHash = await hashPassword(password);

  const owner = await prisma.account.create({
    data: { name, email, role: "OWNER", timezone, passwordHash },
  });

  console.log(`Created Owner account ${owner.email} (${owner.id}).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
