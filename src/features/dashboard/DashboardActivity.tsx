"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Activity, ChevronDown, ChevronUp } from "lucide-react";
import { useListQuery, type ResourceRecord } from "@/lib/store/workspace-api";
import { activityIcons, eventDate, eventLabel, eventTime } from "@/features/api-workspace/ActivityTimeline";
import { ActivityOrganization } from "@/features/api-workspace/ActivityOrganization";

const PAGE_SIZE = 5;

function FeedItems({ records }: { records: ResourceRecord[] }) {
  return <div className="dashboard-feed-items">{records.map((record) => {
    const { resource, title, action } = eventLabel(record);
    const Icon = activityIcons[resource as keyof typeof activityIcons] || Activity;
    return <article className={`dashboard-feed-item dashboard-feed-item--${action || "other"}`} key={record.id}>
      <span className="dashboard-feed-icon"><Icon size={18} strokeWidth={1.8}/></span>
      <div><div className="activity-title-line"><strong>{title}</strong><ActivityOrganization record={record}/></div>
        <small>{eventDate(record.occurredAt)} · {eventTime(record.occurredAt)}</small></div>
    </article>;
  })}</div>;
}

function ExtraPage({ page, settled, retrying }: {
  page: number; settled: (success: boolean) => void; retrying: () => void;
}) {
  const { data, isFetching, isError, refetch } = useListQuery({ resource: "activity", page, limit: PAGE_SIZE });
  useEffect(() => {
    if (!isFetching && (data || isError)) settled(!isError);
  }, [data, isFetching, isError, settled]);
  if (isError) return <p className="feed-error" role="alert">Could not load more activity.{" "}
    <button onClick={() => { retrying(); void refetch(); }}>Retry</button></p>;
  return data ? <FeedItems records={data.data}/> : <p className="empty-state" role="status">Loading activity…</p>;
}

export function DashboardActivity({ records, total, loading }: {
  records: ResourceRecord[]; total: number; loading: boolean;
}) {
  const [pages, setPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const settled = useCallback((success: boolean) => {
    setLoadingMore(false);
    setFailed(!success);
  }, []);
  const retrying = useCallback(() => { setLoadingMore(true); setFailed(false); }, []);
  return <section className="panel dashboard-activity" id="activity">
    <div className="panel-heading">
      <div><div className="eyebrow">WORKSPACE FEED</div><h2>Activity</h2><p>Recent workspace changes</p></div>
      <Link className="feed-view-all" href="/api-workspace?resource=activity">View all</Link>
    </div>
    {records.length > 0 && <FeedItems records={records}/>}
    {Array.from({ length: pages - 1 }, (_, index) =>
      <ExtraPage key={index + 2} page={index + 2} settled={settled} retrying={retrying}/>)}
    {!loading && !records.length && <p className="empty-state">No activity yet.</p>}
    <div className="feed-controls">
      {pages * PAGE_SIZE < total && <button type="button" className="feed-load-more"
        disabled={loadingMore || failed} onClick={() => { setLoadingMore(true); setPages((count) => count + 1); }}>
        {loadingMore ? "Loading…" : "Load more"} <ChevronDown size={16}/>
      </button>}
      {pages > 1 && <button type="button" className="feed-load-less" disabled={loadingMore}
        onClick={() => { setPages(1); setFailed(false); }}>
        Load less <ChevronUp size={16}/>
      </button>}
    </div>
    {total > 0 && pages * PAGE_SIZE >= total && <p className="feed-end">All activity loaded</p>}
  </section>;
}
