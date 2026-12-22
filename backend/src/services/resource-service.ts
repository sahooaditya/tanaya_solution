import { HttpError } from "../middleware/errors";
import type { ResourceRepository, Result } from "../repositories/postgres-repository";

export class ResourceService<T extends object> {
  constructor(
    private repository: ResourceRepository<T>,
    private hooks: {
      validate?: (data: T) => Result<void>;
      beforeRemove?: (id: string) => Result<void>;
      changed?: (id: string, action: "created" | "updated" | "deleted") => Result<void>;
    } = {},
  ) {}
  async list() { return this.repository.list(); }
  async get(id: string) {
    const record = await this.repository.find(id);
    if (!record) throw new HttpError(404, "Record not found.");
    return record;
  }
  async create(data: T) {
    await this.hooks.validate?.(data);
    const record = await this.repository.create(data);
    await this.hooks.changed?.(record.id, "created");
    return record;
  }
  async update(id: string, data: T) {
    await this.get(id);
    await this.hooks.validate?.(data);
    const record = await this.repository.update(id, data);
    if (!record) throw new HttpError(404, "Record not found.");
    await this.hooks.changed?.(id, "updated");
    return record;
  }
  async remove(id: string) {
    await this.get(id);
    await this.hooks.beforeRemove?.(id);
    await this.repository.remove(id);
    await this.hooks.changed?.(id, "deleted");
  }
}
