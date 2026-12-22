import { JobQueue } from "./job-queue";
import { WorkspaceEvents } from "./workspace-events";

const tick = () => new Promise<void>(resolve => setImmediate(resolve));

it("runs jobs in order and records failures without blocking later jobs", async () => {
  const queue = new JobQueue();
  const order: number[] = [];
  const first = queue.enqueue(async () => { order.push(1); return "ok"; });
  const failed = queue.enqueue(async () => { order.push(2); throw new Error(); });
  const last = queue.enqueue(async () => { order.push(3); return 42; });
  expect(first.status).toBe("queued");
  await tick();
  expect(order).toEqual([1, 2, 3]);
  expect(queue.get(first.id)).toMatchObject({ status: "completed", result: "ok" });
  expect(queue.get(failed.id)).toMatchObject({ status: "failed" });
  expect(queue.get(last.id)).toMatchObject({ status: "completed", result: 42 });
});

it("publishes changes and removes subscriptions", () => {
  const events = new WorkspaceEvents();
  const listener = jest.fn();
  const unsubscribe = events.subscribe(listener);
  const change = { resource: "tasks", id: "t1", action: "updated" as const, at: "now" };
  events.publish(change);
  expect(listener).toHaveBeenCalledWith({ ...change, sequence: 1 });
  unsubscribe();
  events.publish(change);
  expect(listener).toHaveBeenCalledTimes(1);
});
