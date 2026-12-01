// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Labels, filters and hints for the console Users page (D8). The server
// enforces who may do what (apps/functions/users/policy.js); these only decide
// what the page offers.
import type { AdminUser } from "@/types";

export const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  provincial_admin: "Provincial Admin",
  admin: "Admin (legacy)",
  municipal_admin: "Municipal Admin",
  barangay_admin: "Barangay Admin",
  auditor: "Auditor / Oversight",
  citizen: "Citizen",
};

/** A profile with no role is a resident's, as in firestore.rules. */
export const roleOf = (u: Pick<AdminUser, "role">): string => u.role || "citizen";

/** Readable role; a role this page doesn't know shows as stored. */
export const roleLabel = (role: string | undefined): string => ROLE_LABEL[role || "citizen"] ?? role ?? "Citizen";

/** Any role other than citizen counts as staff, including roles added later. */
export const isStaff = (u: Pick<AdminUser, "role">): boolean => roleOf(u) !== "citizen";

export type RoleFilter = "admins" | "citizens" | "test" | "all";

export const ROLE_FILTERS: { value: RoleFilter; label: string }[] = [
  { value: "admins", label: "Admins and staff" },
  { value: "citizens", label: "Citizens" },
  { value: "test", label: "Test accounts" },
  { value: "all", label: "All users" },
];

export function matchesRoleFilter(u: AdminUser, f: RoleFilter): boolean {
  if (f === "admins") return isStaff(u);
  if (f === "citizens") return !isStaff(u);
  if (f === "test") return u.testAccount === true;
  return true;
}

/** A Barangay Admin with no barangay can see no reports (firestore.rules barangayScoped). */
export const missingBarangay = (u: AdminUser): boolean => roleOf(u) === "barangay_admin" && !u.barangay;

/** Why a profile looks incomplete (shown as a hint; names are never changed automatically), or null. */
export function incompleteReason(u: AdminUser): string | null {
  const name = (u.name ?? "").trim();
  if (!name) return "No name on this profile.";
  // Province-wide staff have no town; residents and town staff need one.
  if (!u.municipality && ["citizen", "municipal_admin", "barangay_admin"].includes(roleOf(u))) {
    return "No municipality on this profile.";
  }
  if (/[a-z]/.test(name) && name === name.toLowerCase()) return "Name is all lowercase; ask the person to update their profile.";
  return null;
}

/**
 * Whether a Super Admin may delete this account from the console (open
 * question 11 has no answer yet): never yourself; a resident's account only
 * when it is marked as a test account. Real residents can be deactivated.
 */
export function canDelete(u: AdminUser, myUid: string | undefined): boolean {
  if (u.id === myUid) return false;
  return isStaff(u) || u.testAccount === true;
}

/** Deleting these roles asks for an extra confirmation. */
export const isSeniorAdmin = (u: AdminUser): boolean =>
  ["super_admin", "provincial_admin", "admin"].includes(roleOf(u));

/** What a person types to confirm deleting one account. */
export const confirmPhrase = (u: AdminUser): string => (u.name ?? "").trim() || u.phoneNumber || "DELETE";
