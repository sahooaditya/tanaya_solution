import type { Project } from "@/features/projects/types";
import type { Role } from "./roles";
import { sampleProjects } from "./fixtures";

export const roleViews: Record<Role, {
  projectIds: string[];
  canAddDraft: boolean;
  summary: { label: string; value: string }[];
  focusTitle: string;
  focusItems: string[];
}> = {
  auditor: {
    projectIds: ["p1", "p2", "p3"], canAddDraft: false,
    summary: [{ label: "Projects in review", value: "3" }, { label: "Review priorities", value: "2" }],
    focusTitle: "Review priorities",
    focusItems: ["Review milestone records", "Check recent project activity"],
  },
  admin: {
    projectIds: ["p1", "p2", "p3"], canAddDraft: false,
    summary: [{ label: "Organizations", value: "2" }, { label: "Active projects", value: "2" }],
    focusTitle: "Platform activity",
    focusItems: ["Studio North joined the workspace", "Website refresh reached 72%"],
  },
  owner: {
    projectIds: ["p1", "p2"], canAddDraft: true,
    summary: [{ label: "Organization projects", value: "2" }, { label: "Projects at risk", value: "1" }],
    focusTitle: "Organization priorities",
    focusItems: ["Review mobile onboarding delivery", "Confirm the website launch milestone"],
  },
  manager: {
    projectIds: ["p1", "p2", "p3"], canAddDraft: true,
    summary: [{ label: "Portfolio projects", value: "3" }, { label: "Projects at risk", value: "1" }],
    focusTitle: "Delivery priorities",
    focusItems: ["Review the onboarding schedule", "Prepare the quarterly planning kickoff"],
  },
  member: {
    projectIds: ["p1"], canAddDraft: false,
    summary: [{ label: "Assigned projects", value: "1" }, { label: "Open tasks", value: "3" }],
    focusTitle: "My next tasks",
    focusItems: ["Review homepage copy", "Prepare design handoff"],
  },
};

export function projectsForRole(role: Role): Project[] {
  return sampleProjects.filter((project) => roleViews[role].projectIds.includes(project.id));
}
