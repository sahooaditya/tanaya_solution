import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Dashboard } from "@/features/dashboard/Dashboard";
import { isRole } from "@/features/dashboard/roles";

export default function WorkspacePage({ params }: { params: { role: string } }) {
  if (!isRole(params.role)) notFound();
  return (
    <WorkspaceShell role={params.role}>
      <Dashboard role={params.role} />
    </WorkspaceShell>
  );
}
