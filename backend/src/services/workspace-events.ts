import { EventEmitter } from "node:events";

export type WorkspaceEvent = { resource: string; id: string; action: "created" | "updated" | "deleted"; at: string };

export class WorkspaceEvents {
  private emitter = new EventEmitter();
  private sequence = 0;

  constructor() { this.emitter.setMaxListeners(0); }

  publish(event: WorkspaceEvent) {
    this.emitter.emit("change", { ...event, sequence: ++this.sequence });
  }

  subscribe(listener: (event: WorkspaceEvent & { sequence: number }) => void) {
    this.emitter.on("change", listener);
    return () => { this.emitter.off("change", listener); };
  }
}
