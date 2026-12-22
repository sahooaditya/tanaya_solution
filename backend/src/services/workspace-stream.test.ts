import request from "supertest";
import { createApp } from "../app";

it("streams a workspace change after a record is created", async () => {
  const app = createApp();
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing server address");
  const controller = new AbortController();
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/events`, { signal: controller.signal });
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body!.getReader();
    await reader.read();
    const created = await request(app).post("/api/v1/organizations").send({ name: "Studio" }).expect(201);
    const chunk = await reader.read();
    const message = new TextDecoder().decode(chunk.value);
    expect(message).toContain("event: workspace-change");
    expect(message).toContain(created.body.data.id);
  } finally {
    controller.abort();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
