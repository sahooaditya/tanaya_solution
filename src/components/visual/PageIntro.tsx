import { WorkspaceArt } from "./WorkspaceArt";
import type { ReactNode } from "react";

export function PageIntro({ eyebrow, title, description, action, variant = "compact" }: {
  eyebrow: string; title: string; description: string; action?: ReactNode; variant?: "compact" | "hero";
}) {
  return <header className={`page-intro page-intro--${variant}`}>
    <div className="page-intro-copy">
      <div className="intro-kicker"><span />{eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
      {action && <div className="intro-action">{action}</div>}
    </div>
    <WorkspaceArt className="intro-art"/>
  </header>;
}
