export const PERMISSIONS = {
  "admin.access": "Access the administration area",
  "products.write": "Create and edit shoe models, generations and images",
  "brands.write": "Create and edit brands",
  "specs.write": "Edit technical specifications",
  "retailers.write": "Manage retailers and listings",
  "prices.write": "Manually record prices",
  "reviews.moderate": "Moderate user reviews",
  "users.manage": "Manage users and roles",
  "content.write": "Write editorial content",
  "content.publish": "Publish editorial content",
  "data.view": "View the data intelligence module",
  "data.approve": "Approve discoveries and specification changes",
  "integrations.manage": "Configure data sources and integrations",
  "jobs.run": "Trigger and retry background jobs",
  "analytics.view": "View analytics and revenue reports",
  "seo.manage": "Manage SEO settings",
  "settings.manage": "Manage platform settings and publishing rules",
  "audit.view": "View audit logs",
} as const;
export type PermissionKey = keyof typeof PERMISSIONS;

export const ROLE_PERMISSIONS: Record<string, PermissionKey[]> = {
  user: [],
  editor: ["admin.access", "content.write", "content.publish", "reviews.moderate", "data.view", "analytics.view", "seo.manage"],
  data_steward: ["admin.access", "data.view", "data.approve", "products.write", "specs.write", "retailers.write", "prices.write", "jobs.run"],
  admin: (Object.keys(PERMISSIONS) as PermissionKey[]).filter((p) => p !== "users.manage"),
  super_admin: Object.keys(PERMISSIONS) as PermissionKey[],
};

export const ROLE_NAMES: Record<string, string> = {
  user: "Runner", editor: "Editor", data_steward: "Data steward", admin: "Administrator", super_admin: "Super administrator",
};

export function can(perms: readonly string[] | undefined | null, p: PermissionKey) {
  return !!perms && perms.includes(p);
}
