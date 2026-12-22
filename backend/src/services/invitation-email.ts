import { HttpError } from "../middleware/errors";
import type { Database } from "../repositories/postgres-repository";

type EmailConfig = { apiKey: string; from: string };
type SendRequest = (url: string, options: RequestInit) => Promise<Response>;

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

export function invitationMessage(organization: string) {
  const name = escapeHtml(organization);
  return {
    subject: `You're invited to ${organization} on WorkSphere`,
    text: `Hello,\n\nYou have been invited to the ${organization} workspace on WorkSphere.\nPlease contact your workspace administrator for next steps.\n\nThe WorkSphere team`,
    html: `<div style="background:#f4f2fb;padding:32px 16px;font-family:Arial,sans-serif;color:#27233f">
      <div style="max-width:540px;margin:auto;background:#fff;border-radius:16px;overflow:hidden">
        <div style="background:#493499;color:#fff;padding:24px 28px;font-size:22px;font-weight:bold">WorkSphere</div>
        <div style="padding:28px">
          <h1 style="font-size:25px;margin:0 0 18px">You're invited!</h1>
          <p style="line-height:1.6">Hello,</p>
          <p style="line-height:1.6">You've been invited to the <strong>${name}</strong> workspace on WorkSphere.</p>
          <p style="line-height:1.6">Please contact your workspace administrator for next steps.</p>
          <p style="margin-top:26px;color:#625a79">The WorkSphere team</p>
        </div>
      </div>
    </div>`,
  };
}

export function emailConfig(): EmailConfig | undefined {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.INVITATION_EMAIL_FROM;
  return apiKey && from ? { apiKey, from } : undefined;
}

function providerError(status: number, body: { message?: string; name?: string }) {
  const detail = `${body.name ?? ""} ${body.message ?? ""}`.toLowerCase();
  if (detail.includes("domain") && (detail.includes("verified") || detail.includes("verification"))) {
    return "The sender domain is not verified in Resend. Use an address on your verified domain.";
  }
  if (detail.includes("testing email") || detail.includes("own email address")) {
    return "Resend's test sender can only send to permitted test recipients. Use your account email or a verified sender domain.";
  }
  if (status === 401 || detail.includes("api key")) return "Resend rejected the API key. Check the backend email configuration.";
  if (status === 429) return "Resend's rate limit was reached. Try again later.";
  return `Resend rejected the email request (HTTP ${status}). Check the Resend dashboard for details.`;
}

export async function sendInvitationEmail(
  db: Database,
  id: string,
  config: EmailConfig | undefined = emailConfig(),
  send: SendRequest = fetch,
) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new HttpError(400, "Invalid invitation ID.");
  }
  if (!config) throw new HttpError(503, "Invitation email delivery is not configured.");

  const claim = await db.query(
    `UPDATE invitations SET email_delivery_status = 'sending'
     WHERE id = $1 AND email_delivery_status IN ('pending', 'failed')
     RETURNING id, jsonb_build_object('email', email, 'organizationId', organization_id) AS payload`,
    [id],
  );
  if (!claim.rows[0])
    throw new HttpError(
      409,
      "Invitation is missing or delivery is already in progress or completed.",
    );
  const invitation = claim.rows[0].payload as { email: string; organizationId: string };
  const organization = await db.query(
    "SELECT id, jsonb_build_object('name', name) AS payload FROM organizations WHERE id = $1",
    [invitation.organizationId],
  );
  const name =
    (organization.rows[0]?.payload as { name?: string } | undefined)?.name ?? "your organization";
  const message = invitationMessage(name);
  let response: Response;
  try {
    response = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.from,
        to: [invitation.email],
        ...message,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    await db.query("UPDATE invitations SET email_delivery_status = 'unknown' WHERE id = $1", [id]);
    throw new HttpError(
      502,
      "Email delivery could not be confirmed. Check the provider before retrying.",
    );
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => ({})) as { message?: string; name?: string };
    await db.query("UPDATE invitations SET email_delivery_status = 'failed' WHERE id = $1", [id]);
    throw new HttpError(502, providerError(response.status, detail));
  }
  const result = (await response.json().catch(() => ({}))) as { id?: string };
  await db.query(
    "UPDATE invitations SET email_delivery_status = 'sent', email_provider_id = $2, email_sent_at = now() WHERE id = $1",
    [id, result.id ?? null],
  );
  return { id, deliveryStatus: "sent" };
}
