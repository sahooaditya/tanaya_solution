import { render, screen } from "@testing-library/react";
import { WorkspaceShell } from "./WorkspaceShell";

jest.mock("next/navigation", () => ({
  usePathname: () => "/processing-reports",
}));

describe("workspace navigation", () => {
  it("links report visitors back to dashboard sections", () => {
    render(<WorkspaceShell role="manager"><p>Report</p></WorkspaceShell>);
    for (const [label, section] of [["Overview", "overview"], ["Projects", "projects"],
      ["Tasks", "tasks"], ["Activity", "activity"]]) {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute("href", `/workspace/manager#${section}`);
    }
    expect(screen.getByRole("link", { name: "Processing reports" })).toHaveAttribute("aria-current", "page");
  });
});
