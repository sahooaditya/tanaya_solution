import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { PageIntro } from "@/components/visual/PageIntro";
import { JobPanel } from "./JobPanel";

export default function BackgroundJobs() {
  return <WorkspaceShell role="manager">
    <PageIntro eyebrow="Workspace operations" title="Background jobs"
      description="Generate a project summary and follow its progress."/>
    <JobPanel/>
  </WorkspaceShell>;
}
