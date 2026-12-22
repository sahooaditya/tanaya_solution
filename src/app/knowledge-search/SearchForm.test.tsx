import { fireEvent, render, screen } from "@testing-library/react";
import { SearchForm } from "./SearchForm";

it("shows project and task choices for the selected organization", () => {
  render(<SearchForm organizations={[{ organization_id: "a", organization_name: "Studio" },
    { organization_id: "b", organization_name: "Group" }]}
    projects={[{ id: "p1", organizationId: "a", label: "Website" }, { id: "p2", organizationId: "b", label: "Mobile" }]}
    tasks={[{ id: "t1", organizationId: "a", label: "Design homepage" }]}
    initialOrganization="a" initialQuery="" />);
  expect(screen.getByRole("option", { name: "Website" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "Design homepage" })).toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Mobile" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Organization"), { target: { value: "b" } });
  expect(screen.getByRole("option", { name: "Mobile" })).toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Website" })).not.toBeInTheDocument();
});
