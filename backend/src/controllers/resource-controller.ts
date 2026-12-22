import { Router, type RequestHandler, type Request, type Response } from "express";
import { z } from "zod";
import { ResourceService } from "../services/resource-service";

function handle(fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler {
  return (req, res, next) => { void fn(req, res).catch(next); };
}

export function createResourceController<T extends object>(
  schema: z.ZodType<T>, service: ResourceService<T>, readOnly = false,
) {
  const router = Router();
  router.get("/", handle(async (req, res) => {
    const query = z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().max(160).optional(),
      status: z.string().optional(),
      organizationId: z.string().uuid().optional(),
      projectId: z.string().uuid().optional(),
      taskId: z.string().uuid().optional(),
    }).parse(req.query);
    const { page, limit, search, ...filters } = query;
    const records = (await service.list()).filter((record) => {
      const fields = record as Record<string, unknown>;
      return Object.entries(filters).every(([key, value]) => value === undefined || fields[key] === value) &&
        (!search || ["name", "title", "body", "message", "email"].some((key) =>
          typeof fields[key] === "string" && (fields[key] as string).toLowerCase().includes(search.toLowerCase())));
    });
    res.json({ data: records.slice((page - 1) * limit, page * limit), meta: { page, limit, total: records.length } });
  }));
  router.get("/:id", handle(async (req, res) => res.json({ data: await service.get(req.params.id) })));
  if (!readOnly) {
    router.post("/", handle(async (req, res) => {
      const data = schema.parse(req.body);
      return res.status(201).json({ data: await service.create(data) });
    }));
    router.patch("/:id", handle(async (req, res) => {
      const current = await service.get(req.params.id);
      const patch = z.record(z.unknown()).parse(req.body);
      const data = schema.parse({ ...current, ...patch });
      return res.json({ data: await service.update(req.params.id, data) });
    }));
    router.delete("/:id", handle(async (req, res) => {
      await service.remove(req.params.id);
      return res.status(204).end();
    }));
  }
  return router;
}
