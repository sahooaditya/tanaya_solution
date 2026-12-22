import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Dashboard } from "@/features/dashboard/Dashboard";

export default function Home() {
  return <WorkspaceShell role="manager"><Dashboard role="manager" /></WorkspaceShell>;
}
