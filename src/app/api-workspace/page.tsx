import { ApiWorkspace } from "@/features/api-workspace/ApiWorkspace";
import { resources, type Resource } from "@/lib/store/resources";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

export default function Page({ searchParams }: { searchParams: { resource?: string } }) {
  const resource = resources.find((item) => item === searchParams.resource) ?? "organizations";
  return <WorkspaceShell role="manager"><ApiWorkspace key={resource} initialResource={resource as Resource} /></WorkspaceShell>;
}
