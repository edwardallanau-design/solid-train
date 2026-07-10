import type { Role } from "@/lib/auth.config";

// Owner manages Manager + Staff; Manager manages Staff only. Mirrors the
// creation/reset/list authorization matrix (Story 1 decision ledger #9).
const MANAGEABLE_ROLES: Record<Role, Role[]> = {
  OWNER: ["MANAGER", "STAFF"],
  MANAGER: ["STAFF"],
  STAFF: [],
};

export function manageableRolesFor(actorRole: Role): Role[] {
  return MANAGEABLE_ROLES[actorRole];
}

export function canManageRole(actorRole: Role, targetRole: Role): boolean {
  return MANAGEABLE_ROLES[actorRole].includes(targetRole);
}
