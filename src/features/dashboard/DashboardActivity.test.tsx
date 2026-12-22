import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DashboardActivity } from "./DashboardActivity";
import { useListQuery } from "@/lib/store/workspace-api";

jest.mock("@/lib/store/workspace-api", () => ({ useListQuery: jest.fn() }));

it("loads another page without removing the first events", async () => {
  (useListQuery as jest.Mock).mockReturnValue({
    data: { data: [{ id: "e2", resource: "tasks", message: "tasks updated", occurredAt: "2026-12-19T12:00:00Z" }],
      meta: { total: 6 } }, isFetching: false, isError: false, refetch: jest.fn(),
  });
  render(<DashboardActivity records={[{ id: "e1", resource: "projects", message: "projects created",
    occurredAt: "2026-12-20T12:00:00Z" }]} total={6} loading={false}/>);
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  expect(screen.getByText("Project created")).toBeInTheDocument();
  expect(screen.getByText("Task updated")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText("All activity loaded")).toBeInTheDocument());
  expect(useListQuery).toHaveBeenCalledWith({ resource: "activity", page: 2, limit: 5 });
  fireEvent.click(screen.getByRole("button", { name: "Load less" }));
  expect(screen.getByText("Project created")).toBeInTheDocument();
  expect(screen.queryByText("Task updated")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Load more" })).toBeInTheDocument();
});
