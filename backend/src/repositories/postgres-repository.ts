import type { Entity } from "./memory-repository";

export type Result<T> = T | Promise<T>;
export interface ResourceRepository<T extends object> {
  list(): Result<Entity<T>[]>;
  find(id: string): Result<Entity<T> | undefined>;
  create(data: T): Result<Entity<T>>;
  update(id: string, data: T): Result<Entity<T> | undefined>;
  remove(id: string): Result<boolean>;
}

export type QueryResult = { rows: { id: string; payload: object }[]; rowCount: number | null };
export type Database = {
  query: (sql: string, values?: unknown[]) => Promise<QueryResult>;
  end: () => Promise<void>;
};

export function createDatabase(connectionString: string): Database {
  const { Pool } = require("pg") as { Pool: new (options: { connectionString: string }) => Database };
  return new Pool({ connectionString });
}

export class PostgresRepository<T extends object> implements ResourceRepository<T> {
  constructor(private db: Database, private resource: string) {}

  private entity(row: { id: string; payload: object }): Entity<T> {
    return { ...row.payload as T, id: row.id };
  }
  async list() {
    const result = await this.db.query(
      "SELECT id, payload FROM api_resource_records WHERE resource = $1 ORDER BY created_at, id",
      [this.resource],
    );
    return result.rows.map((row) => this.entity(row));
  }
  async find(id: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return undefined;
    const result = await this.db.query(
      "SELECT id, payload FROM api_resource_records WHERE resource = $1 AND id = $2",
      [this.resource, id],
    );
    return result.rows[0] ? this.entity(result.rows[0]) : undefined;
  }
  async create(data: T) {
    const result = await this.db.query(
      "INSERT INTO api_resource_records(resource, payload) VALUES ($1, $2::jsonb) RETURNING id, payload",
      [this.resource, JSON.stringify(data)],
    );
    return this.entity(result.rows[0]);
  }
  async update(id: string, data: T) {
    const result = await this.db.query(
      "UPDATE api_resource_records SET payload = $3::jsonb WHERE resource = $1 AND id = $2 RETURNING id, payload",
      [this.resource, id, JSON.stringify(data)],
    );
    return result.rows[0] ? this.entity(result.rows[0]) : undefined;
  }
  async remove(id: string) {
    const result = await this.db.query(
      "DELETE FROM api_resource_records WHERE resource = $1 AND id = $2",
      [this.resource, id],
    );
    return Boolean(result.rowCount);
  }
}

export class PostgresOrganizationRepository<T extends object> implements ResourceRepository<T> {
  constructor(private db: Database) {}

  private entity(row: { id: string; payload: object }): Entity<T> {
    return { ...row.payload as T, id: row.id };
  }
  async list() {
    const result = await this.db.query(
      "SELECT id, jsonb_build_object('name', name) AS payload FROM organizations ORDER BY created_at, id",
    );
    return result.rows.map((row) => this.entity(row));
  }
  async find(id: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return undefined;
    const result = await this.db.query(
      "SELECT id, jsonb_build_object('name', name) AS payload FROM organizations WHERE id = $1", [id],
    );
    return result.rows[0] ? this.entity(result.rows[0]) : undefined;
  }
  async create(data: T) {
    const result = await this.db.query(
      "INSERT INTO organizations(name) VALUES ($1) RETURNING id, jsonb_build_object('name', name) AS payload",
      [(data as { name: string }).name],
    );
    return this.entity(result.rows[0]);
  }
  async update(id: string, data: T) {
    const result = await this.db.query(
      "UPDATE organizations SET name = $2 WHERE id = $1 RETURNING id, jsonb_build_object('name', name) AS payload",
      [id, (data as { name: string }).name],
    );
    return result.rows[0] ? this.entity(result.rows[0]) : undefined;
  }
  async remove(id: string) {
    const result = await this.db.query("DELETE FROM organizations WHERE id = $1", [id]);
    return Boolean(result.rowCount);
  }
}
