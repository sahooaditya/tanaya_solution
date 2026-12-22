export const roles = {
  auditor: {
    title: "Auditor",
    heading: "Audit overview",
    description: "Review workspace activity and project records.",
    section: "Projects under review",
  },
  admin: {
    title: "Platform administrator",
    heading: "Platform overview",
    description: "Explore organizations and workspace totals.",
    section: "Workspace projects",
  },
  owner: {
    title: "Organization owner",
    heading: "Organization overview",
    description: "Review the portfolio and delivery progress by organization.",
    section: "Organization projects",
  },
  manager: {
    title: "Project manager",
    heading: "Project overview",
    description: "Track task progress and the project portfolio.",
    section: "Delivery portfolio",
  },
  member: {
    title: "Team member",
    heading: "My work",
    description: "Review the workspace task checklist and project records.",
    section: "My projects",
  },
} as const;

export type Role = keyof typeof roles;

export function isRole(value: string): value is Role {
  return Object.prototype.hasOwnProperty.call(roles, value);
}
