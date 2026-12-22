import { Router } from "express";
import { z } from "zod";
import {
  organizationSchema, invitationSchema, teamSchema, projectSchema,
  milestoneSchema, taskSchema, commentSchema, activitySchema,
} from "./modules";
import { MemoryRepository } from "./repositories/memory-repository";
import type { Database, ResourceRepository } from "./repositories/postgres-repository";
import { DomainRepository } from "./repositories/domain-repository";
import { ResourceService } from "./services/resource-service";
import { createResourceController } from "./controllers/resource-controller";
import { HttpError } from "./middleware/errors";
import { sendInvitationEmail } from "./services/invitation-email";
import { WorkspaceEvents } from "./services/workspace-events";
import { JobQueue } from "./services/job-queue";
import { PersistentJobQueue } from "./services/persistent-job-queue";

const references: Record<string, Record<string, string>> = {
  invitations: { organizationId: "organizations" },
  teams: { organizationId: "organizations" },
  projects: { organizationId: "organizations" },
  milestones: { projectId: "projects" },
  tasks: { projectId: "projects" },
  comments: { taskId: "tasks" },
};

export function createApiRouter(db?: Database, onStop?: (stop: () => Promise<void>) => void) {
  const router = Router();
  const events = new WorkspaceEvents();
  const memoryJobs = new JobQueue();
  router.get("/integrations", (_req, res) => {
    res.json({ data: { resend: Boolean(process.env.RESEND_API_KEY && process.env.INVITATION_EMAIL_FROM) } });
  });
  router.get("/events", (_req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.flushHeaders();
    res.write(": connected\n\n");
    const unsubscribe = events.subscribe(event => {
      res.write(`event: workspace-change\ndata: ${JSON.stringify(event)}\n\n`);
    });
    const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 15000);
    res.on("close", () => { clearInterval(heartbeat); unsubscribe(); });
  });
  async function projectSummary() {
      const projects = await (repositories.get("projects") as ResourceRepository<z.infer<typeof projectSchema>>).list();
      const tasks = await (repositories.get("tasks") as ResourceRepository<z.infer<typeof taskSchema>>).list();
      const counts = new Map(projects.map(p => [p.id, {
        projectId: p.id, name: p.name, total: 0, completed: 0,
      }]));
      for (const task of tasks) {
        const row = counts.get(task.projectId);
        if (row) { row.total++; if (task.status === "done") row.completed++; }
      }
    return { projects: [...counts.values()], totalTasks: tasks.length };
  }
  const persistentJobs = db ? new PersistentJobQueue(db, projectSummary) : undefined;
  if (persistentJobs) {
    onStop?.(() => persistentJobs.stop());
    persistentJobs.start();
  }
  router.post("/jobs/project-summary", (_req, res, next) => {
    const job = persistentJobs ? persistentJobs.enqueue() : Promise.resolve(memoryJobs.enqueue(projectSummary));
    void job.then(data => res.status(202).json({ data })).catch(next);
  });
  router.get("/jobs/:id", (req, res, next) => {
    const job = persistentJobs ? persistentJobs.get(req.params.id) : Promise.resolve(memoryJobs.get(req.params.id));
    void job.then(data => {
      if (!data) { res.status(404).json({ error: "Job not found." }); return; }
      res.json({ data });
    }).catch(next);
  });
  function repository<T extends object>(path: string): ResourceRepository<T> {
    return db ? new DomainRepository<T>(db, path) : new MemoryRepository<T>();
  }
  const activityRepository = repository<z.infer<typeof activitySchema>>("activity");
  if (db) {
    router.post("/invitations/:id/send", (req, res, next) => {
      void sendInvitationEmail(db, req.params.id).then(result => res.json({ data: result })).catch(next);
    });
  }
  const repositories = new Map<string, ResourceRepository<object>>();
  function mount<T extends object>(path: string, schema: z.ZodType<T>) {
    const records = repository<T>(path);
    repositories.set(path, records);
    const service = new ResourceService(records, {
      async validate(data) {
        const fields = data as Record<string, unknown>;
        for (const [field, target] of Object.entries(references[path] ?? {})) {
          if (!(await repositories.get(target)?.find(String(fields[field])))) {
            throw new HttpError(400, `${field} does not reference an existing record.`);
          }
        }
      },
      async beforeRemove(id) {
        for (const [source, fields] of Object.entries(references)) {
          for (const [field, target] of Object.entries(fields)) {
            if (target === path && (await repositories.get(source)?.list())?.some(
              (record) => (record as Record<string, unknown>)[field] === id,
            )) throw new HttpError(409, `Record is referenced by ${source}.`);
          }
        }
      },
      async changed(id, action) {
        await activityRepository.create({
          message: `${path} ${action}`, resource: path, resourceId: id,
          occurredAt: new Date().toISOString(),
        });
        events.publish({ resource: path, id, action, at: new Date().toISOString() });
      },
    });
    router.use(`/${path}`, createResourceController(schema, service));
  }
  mount("organizations", organizationSchema);
  mount("invitations", invitationSchema);
  mount("teams", teamSchema);
  mount("projects", projectSchema);
  mount("milestones", milestoneSchema);
  mount("tasks", taskSchema);
  mount("comments", commentSchema);
  router.use("/activity", createResourceController(activitySchema, new ResourceService(activityRepository), true));
  return router;
}

