import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import request from "supertest";
import { createApp } from "../../src/app";
import type { Database } from "../../src/repositories/postgres-repository";
import { sendInvitationEmail } from "../../src/services/invitation-email";

test("API records persist across application instances in PostgreSQL", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(await readFile(new URL("../../database/migrations/001_initial.sql", import.meta.url), "utf8"));
    await pg.exec(await readFile(new URL("../../database/migrations/002_api_resource_records.sql", import.meta.url), "utf8"));
    await pg.exec(await readFile(new URL("../../database/migrations/003_organizations_api.sql", import.meta.url), "utf8"));
    await pg.exec(await readFile(new URL("../../database/migrations/004_domain_api_tables.sql", import.meta.url), "utf8"));
    await pg.exec(await readFile(new URL("../../database/migrations/005_invitation_email.sql", import.meta.url), "utf8"));
    await pg.exec(await readFile(new URL("../../database/migrations/006_background_jobs.sql", import.meta.url), "utf8"));
    const db: Database = {
      async query(sql, values) {
        const result = await pg.query<{ id: string; payload: object }>(sql, values);
        return { rows: result.rows, rowCount: result.affectedRows ?? result.rows.length };
      },
      async end() {},
    };
    const first = createApp(db);
    const org = await request(first).post("/api/v1/organizations").send({ name: "Persistent Studio" }).expect(201);
    const stored = await pg.query<{ name: string }>("SELECT name FROM organizations WHERE id = $1", [org.body.data.id]);
    assert.equal(stored.rows[0].name, "Persistent Studio");
    const second = createApp(db);
    const read = await request(second).get(`/api/v1/organizations/${org.body.data.id}`).expect(200);
    assert.equal(read.body.data.name, "Persistent Studio");
    await request(second).patch(`/api/v1/organizations/${org.body.data.id}`).send({ name: "Updated Studio" }).expect(200);
    const updated = await request(first).get(`/api/v1/organizations/${org.body.data.id}`).expect(200);
    assert.equal(updated.body.data.name, "Updated Studio");
    const activity = await request(second).get("/api/v1/activity").expect(200);
    assert.equal(activity.body.meta.total, 2);
    const project = await request(second).post("/api/v1/projects").send({ organizationId: org.body.data.id, name: "Launch" }).expect(201);
    const task = await request(second).post("/api/v1/tasks").send({ projectId: project.body.data.id, title: "Draft" }).expect(201);
    await request(second).post("/api/v1/comments").send({ taskId: task.body.data.id, body: "Review" }).expect(201);
    await request(second).post("/api/v1/milestones").send({ projectId: project.body.data.id, name: "Review", dueDate: "2027-01-01" }).expect(201);
    await request(second).post("/api/v1/teams").send({ organizationId: org.body.data.id, name: "Design" }).expect(201);
    const invitation = await request(second).post("/api/v1/invitations").send({ organizationId: org.body.data.id, email: "demo@example.test" }).expect(201);
    let sends = 0;
    const provider = async () => { sends++; return Response.json({ id: "mock-message" }); };
    await sendInvitationEmail(db, invitation.body.data.id, { apiKey: "test", from: "demo@example.test" }, provider);
    await assert.rejects(() => sendInvitationEmail(db, invitation.body.data.id, { apiKey: "test", from: "demo@example.test" }, provider));
    assert.equal(sends, 1);
    for (const table of ["projects", "tasks", "comments", "milestones", "teams", "invitations"]) {
      const count = await pg.query<{ count: number }>(`SELECT count(*)::int AS count FROM ${table}`);
      assert.equal(count.rows[0].count, 1, table);
    }
    const audit = await pg.query<{ count: number }>("SELECT count(*)::int AS count FROM audit_events");
    assert.equal(audit.rows[0].count, 8);
    await first.locals.stopJobs?.();
    await second.locals.stopJobs?.();
  } finally { await pg.close(); }
});
