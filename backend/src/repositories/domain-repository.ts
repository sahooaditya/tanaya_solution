import type { Entity } from "./memory-repository";
import type { Database, ResourceRepository } from "./postgres-repository";

// SQL identifiers are fixed here; request values are always passed as parameters.
const tables: Record<string, { table: string; fields: Record<string, string>; organizationFrom?: "projects" | "tasks" }> = {
  organizations: { table: "organizations", fields: { name: "name" } },
  invitations: { table: "invitations", fields: { organizationId: "organization_id", email: "email" } },
  teams: { table: "teams", fields: { organizationId: "organization_id", name: "name" } },
  projects: { table: "projects", fields: { organizationId: "organization_id", name: "name" } },
  milestones: { table: "milestones", fields: { projectId: "project_id", name: "name", dueDate: "due_date" }, organizationFrom: "projects" },
  tasks: { table: "tasks", fields: { projectId: "project_id", title: "title", status: "status" }, organizationFrom: "projects" },
  comments: { table: "comments", fields: { taskId: "task_id", body: "body" }, organizationFrom: "tasks" },
  activity: { table: "audit_events", fields: { resource: "entity_type", resourceId: "entity_id", message: "action", occurredAt: "occurred_at" } },
};

export class DomainRepository<T extends object> implements ResourceRepository<T> {
  private config;
  constructor(private db: Database, resource: string) {
    if (!tables[resource]) throw new Error("Unknown resource");
    this.config = tables[resource];
  }
  private get projection() {
    const pairs = Object.entries(this.config.fields).map(([key, column]) => `'${key}', ${column}`);
    if (this.config.table === "invitations") pairs.push("'deliveryStatus', email_delivery_status");
    return `id, jsonb_strip_nulls(jsonb_build_object(${pairs.join(", ")})) AS payload`;
  }
  private entity(row: { id: string; payload: object }): Entity<T> {
    return { ...row.payload as T, id: row.id };
  }
  async list() {
    const order = this.config.table === "audit_events" ? "occurred_at DESC, id DESC" : "id";
    const result = await this.db.query(`SELECT ${this.projection} FROM ${this.config.table} ORDER BY ${order}`);
    return result.rows.map(row => this.entity(row));
  }
  async find(id: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return undefined;
    const result = await this.db.query(`SELECT ${this.projection} FROM ${this.config.table} WHERE id = $1`, [id]);
    return result.rows[0] ? this.entity(result.rows[0]) : undefined;
  }
  private values(data: T) {
    const fields = Object.entries(this.config.fields);
    const values: unknown[] = fields.map(([key]) => (data as Record<string, unknown>)[key] ?? null);
    const columns = fields.map(([, column]) => column);
    const expressions = fields.map((_, index) => `$${index + 1}`);
    if (this.config.organizationFrom) {
      const reference = this.config.organizationFrom === "projects" ? "projectId" : "taskId";
      const position = fields.findIndex(([key]) => key === reference) + 1;
      columns.push("organization_id");
      expressions.push(`(SELECT organization_id FROM ${this.config.organizationFrom} WHERE id = $${position}::uuid)`);
    }
    return { values, columns, expressions };
  }
  async create(data: T) {
    const { values, columns, expressions } = this.values(data);
    const result = await this.db.query(
      `INSERT INTO ${this.config.table} (${columns.join(", ")}) VALUES (${expressions.join(", ")}) RETURNING ${this.projection}`, values,
    );
    return this.entity(result.rows[0]);
  }
  async update(id: string, data: T) {
    const { values, columns, expressions } = this.values(data);
    const assignments = columns.map((column, index) => `${column} = ${expressions[index]}`);
    values.push(id);
    const result = await this.db.query(
      `UPDATE ${this.config.table} SET ${assignments.join(", ")} WHERE id = $${values.length} RETURNING ${this.projection}`, values,
    );
    return result.rows[0] ? this.entity(result.rows[0]) : undefined;
  }
  async remove(id: string) {
    const result = await this.db.query(`DELETE FROM ${this.config.table} WHERE id = $1`, [id]);
    return Boolean(result.rowCount);
  }
}
