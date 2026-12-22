import { buildLiveReport } from "./live-data";

it("includes all organizations and their current projects and tasks", () => {
  const result = buildLiveReport(
    [{ id: "a", name: "QsImpACT" }, { id: "b", name: "ABC Technology" }, { id: "c", name: "Aditya" }],
    [{ id: "p1", name: "Development", organizationId: "a" }, { id: "p2", name: "Website", organizationId: "b" }],
    [{ id: "t1", title: "Build", projectId: "p1", status: "todo", dueDate: "2026-01-01" },
      { id: "t2", title: "Design", projectId: "p2", status: "done" }],
    "2026-01-06",
  );
  expect(result.catalog.organizations).toHaveLength(3);
  expect(result.catalog.organizations[0].projects[0].project_name).toBe("Development");
  expect(result.catalog.organizations[2].projects).toHaveLength(0);
  expect(result.report.projects[0].overdue).toBe(1);
  expect(result.report.summary.completed).toBe(1);
  expect(result.tasks[0].organization_name).toBe("QsImpACT");
});
