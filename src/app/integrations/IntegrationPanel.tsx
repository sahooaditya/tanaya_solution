"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function IntegrationPanel() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void fetch("/api/v1/integrations").then(async response => {
      if (!response.ok) throw new Error();
      const body = await response.json() as { data: { resend: boolean } };
      if (active) setConfigured(body.data.resend);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  return <section className="panel">
    <h2>Resend invitation email</h2>
    <p role="status">{error ? "Could not load provider status." :
      configured === null ? "Checking status…" : configured ? "Configured" : "Not configured"}</p>
    <p>Create an invitation and select Send email in <Link href="/api-workspace?resource=invitations">API Workspace</Link>.</p>
    {!configured && !error && configured !== null && <p>See the backend README for email setup.</p>}
  </section>;
}
