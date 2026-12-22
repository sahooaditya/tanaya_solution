import Link from "next/link";
import { ArrowUpRight, CheckSquare2, FolderKanban } from "lucide-react";

export function KnowledgeResultCard({ kind, title, context, text, source, score }: {
  kind: "project" | "task"; title: string; context?: string; text: string; source: string; score: number;
}) {
  const Icon = kind === "project" ? FolderKanban : CheckSquare2;
  const percentage = Math.round(Math.max(0, Math.min(1, score)) * 100);
  return <article className={`knowledge-card knowledge-card--${kind}`}>
    <div className="knowledge-card-top">
      <span className="knowledge-card-icon"><Icon size={21} strokeWidth={1.8}/></span>
      <span className="knowledge-kind">{kind === "project" ? "Project" : "Task"}</span>
    </div>
    <h3>{title}</h3>
    {context && <p className="knowledge-context">{context}</p>}
    <p className="knowledge-excerpt">{text}</p>
    <div className="knowledge-score">
      <div><span>Feature similarity</span><strong>{percentage}%</strong></div>
      <div className="knowledge-track" role="meter" aria-label="Feature similarity"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
        <span style={{ width: `${percentage}%` }}/>
      </div>
    </div>
    <div className="knowledge-card-footer">
      <details><summary>Source reference</summary><code>{source}</code></details>
      <Link href={`/api-workspace?resource=${kind === "project" ? "projects" : "tasks"}`}>
        Browse {kind === "project" ? "projects" : "tasks"} <ArrowUpRight size={15}/>
      </Link>
    </div>
  </article>;
}
