import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { PageIntro } from "@/components/visual/PageIntro";
import { IntegrationPanel } from "./IntegrationPanel";

export default function IntegrationsPage() {
  return <WorkspaceShell role="manager">
    <PageIntro eyebrow="Workspace operations" title="Integrations"
      description="View invitation email provider status."/>
    <IntegrationPanel/>
  </WorkspaceShell>;
}
