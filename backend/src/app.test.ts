import request from "supertest";
import { createApp } from "./app";

describe("WorkSphere API", () => {
  it("generates a background project summary", async () => {
    const app = createApp();
    const org = await request(app).post("/api/v1/organizations").send({ name: "Studio" }).expect(201);
    const project = await request(app).post("/api/v1/projects")
      .send({ organizationId: org.body.data.id, name: "Website" }).expect(201);
    await request(app).post("/api/v1/tasks")
      .send({ projectId: project.body.data.id, title: "Review", status: "done" }).expect(201);
    const job = await request(app).post("/api/v1/jobs/project-summary").expect(202);
    const result = await request(app).get(`/api/v1/jobs/${job.body.data.id}`).expect(200);
    expect(result.body.data).toMatchObject({ status: "completed", result: {
      totalTasks: 1, projects: [{ name: "Website", total: 1, completed: 1 }],
    } });
    await request(app).get("/api/v1/jobs/missing").expect(404);
  });
  it("reports health", async () => {
    await request(createApp()).get("/health").expect(200, { status: "ok" });
  });

  it("creates an organization and records its activity", async () => {
    const app = createApp();
    const created = await request(app)
      .post("/api/v1/organizations")
      .send({ name: "Example Studio" })
      .expect(201);
    const id = created.body.data.id;
    await request(app).get(`/api/v1/organizations/${id}`).expect(200);
    const activity = await request(app).get("/api/v1/activity").expect(200);
    expect(activity.body.data[0]).toMatchObject({ resource: "organizations", resourceId: id });
  });

  it("validates input and handles missing records", async () => {
    const app = createApp();
    await request(app).post("/api/v1/projects").send({ name: "" }).expect(400);
    await request(app).get("/api/v1/projects/missing").expect(404);
    await request(app).get("/unknown").expect(404);
  });

  it("creates a project and task using returned identifiers", async () => {
    const app = createApp();
    const org = await request(app).post("/api/v1/organizations").send({ name: "Studio" }).expect(201);
    const project = await request(app).post("/api/v1/projects")
      .send({ organizationId: org.body.data.id, name: "Launch" }).expect(201);
    const task = await request(app).post("/api/v1/tasks")
      .send({ projectId: project.body.data.id, title: "Draft" }).expect(201);
    expect(task.body.data.status).toBe("todo");
  });

  it("returns a useful error for malformed JSON", async () => {
    await request(createApp()).post("/api/v1/organizations")
      .set("Content-Type", "application/json").send("{").expect(400);
  });

  it("updates and deletes records with activity history", async () => {
    const app = createApp();
    const created = await request(app).post("/api/v1/organizations").send({ name: "Studio" }).expect(201);
    const id = created.body.data.id;
    const updated = await request(app).patch(`/api/v1/organizations/${id}`)
      .send({ name: "Studio North" }).expect(200);
    expect(updated.body.data.name).toBe("Studio North");
    await request(app).delete(`/api/v1/organizations/${id}`).expect(204);
    await request(app).get(`/api/v1/organizations/${id}`).expect(404);
    const activity = await request(app).get("/api/v1/activity").expect(200);
    expect(activity.body.data.map((item: { message: string }) => item.message)).toEqual([
      "organizations created", "organizations updated", "organizations deleted",
    ]);
  });

  it("paginates and filters lists", async () => {
    const app = createApp();
    for (const name of ["North", "South", "Northern"]) {
      await request(app).post("/api/v1/organizations").send({ name }).expect(201);
    }
    const result = await request(app).get("/api/v1/organizations?search=north&limit=1&page=2").expect(200);
    expect(result.body.meta).toEqual({ page: 2, limit: 1, total: 2 });
    expect(result.body.data[0].name).toBe("Northern");
    await request(app).get("/api/v1/organizations?limit=0").expect(400);
  });

  it("rejects missing references and deletion of referenced records", async () => {
    const app = createApp();
    await request(app).post("/api/v1/projects")
      .send({ organizationId: "00000000-0000-4000-8000-000000000000", name: "Launch" }).expect(400);
    const org = await request(app).post("/api/v1/organizations").send({ name: "Studio" }).expect(201);
    await request(app).post("/api/v1/projects")
      .send({ organizationId: org.body.data.id, name: "Launch" }).expect(201);
    await request(app).delete(`/api/v1/organizations/${org.body.data.id}`).expect(409);
  });

  it("validates updates and keeps activity read-only", async () => {
    const app = createApp();
    const org = await request(app).post("/api/v1/organizations").send({ name: "Studio" }).expect(201);
    await request(app).patch(`/api/v1/organizations/${org.body.data.id}`).send({ name: "" }).expect(400);
    await request(app).post("/api/v1/activity").send({}).expect(404);
  });
});
