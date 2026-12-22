import { LiveDashboard } from "./LiveDashboard";
import type { Role } from "./roles";

export function Dashboard({ role }: { role: Role }) {
  return <LiveDashboard role={role}/>;
}
