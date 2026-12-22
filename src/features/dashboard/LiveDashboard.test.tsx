import { render, screen } from "@testing-library/react";
import { LiveDashboard } from "./LiveDashboard";
import { useListQuery } from "@/lib/store/workspace-api";
import type { Role } from "./roles";

jest.mock("@/lib/store/workspace-api", () => ({
  resources: ["organizations", "projects", "tasks", "activity"],
  useListQuery: jest.fn(),
  useUpdateMutation: () => [jest.fn(), { isLoading: false }],
}));

describe("live dashboard", () => {
  it("renders connected project and task records", () => {
    const records: Record<string, object[]> = {
      organizations: [{ id: "o1", name: "Studio" }],
      projects: [{ id: "p1", name: "Launch", organizationId: "o1" }],
      tasks: [{ id: "t1", title: "Review copy", status: "todo" }],
      activity: [],
    };
    (useListQuery as jest.Mock).mockImplementation(({ resource }) => ({
      data: { data: records[resource], meta: { total: records[resource].length } },
      isLoading: false, isError: false, refetch: jest.fn(),
    }));
    render(<LiveDashboard role="manager"/>);
    expect(screen.getByText("Launch")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Review copy/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage records" })).toHaveAttribute("href", "/api-workspace");
  });

  it.each([
    ["admin", "Organization directory"],
    ["owner", "Portfolio by organization"],
    ["manager", "Delivery board"],
    ["member", "Task progress"],
    ["auditor", "Review workspace"],
  ] as [Role, string][])("shows the %s dashboard overview", (role, heading) => {
    const records: Record<string, object[]> = {
      organizations: [{ id: "o1", name: "Studio" }],
      projects: [{ id: "p1", name: "Launch", organizationId: "o1" }],
      tasks: [{ id: "t1", title: "Review copy", status: "todo" }],
      activity: [],
    };
    (useListQuery as jest.Mock).mockImplementation(({ resource }) => ({
      data: { data: records[resource], meta: { total: records[resource].length } },
      isLoading: false, isError: false, refetch: jest.fn(),
    }));
    render(<LiveDashboard role={role}/>);
    expect(screen.getByRole("heading", { name: heading, level: 2 })).toBeInTheDocument();
    expect(screen.getByText("Launch")).toBeInTheDocument();
    expect(screen.getAllByText("Studio").length).toBeGreaterThan(0);
  });
});
