import { auth } from "@/lib/auth";
import { ForbiddenError } from "@/lib/errors";
import type { Role } from "@/lib/auth.config";

export async function requireSession() {
  const session = await auth();
  if (!session?.user) {
    throw new ForbiddenError("Not signed in.");
  }
  return session;
}

export async function requireRole(...roles: Role[]) {
  const session = await requireSession();
  if (!roles.includes(session.user.role)) {
    throw new ForbiddenError("You do not have access to this operation.");
  }
  return session;
}
