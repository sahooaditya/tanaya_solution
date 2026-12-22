import { fireEvent, render, screen } from "@testing-library/react";
import { ActivityTimeline } from "./ActivityTimeline";

it("shows readable events and reveals IDs only in details", () => {
  render(<ActivityTimeline records={[{ id: "event-1", resource: "tasks", message: "tasks created",
    resourceId: "task-1", occurredAt: "2026-12-19T22:29:47+05:30" }]}/>);
  expect(screen.getByRole("heading", { name: "Task created" })).toBeInTheDocument();
  expect(screen.getByText("10:29 PM UTC+05:30")).toBeInTheDocument();
  expect(screen.queryByText("task-1")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "View details" }));
  expect(screen.getByText("task-1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Hide details" }));
  expect(screen.queryByText("task-1")).not.toBeInTheDocument();
});
