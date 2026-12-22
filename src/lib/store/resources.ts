export const resources = [
  "organizations", "teams", "invitations", "projects",
  "milestones", "tasks", "comments", "activity",
] as const;
export type Resource = (typeof resources)[number];
export type WritableResource = Exclude<Resource, "activity">;
