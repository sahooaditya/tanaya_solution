import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiWorkspace } from "./ApiWorkspace";
import { useListQuery, useCreateMutation, useRemoveMutation, useUpdateMutation,
  useGetQuery, useSendInvitationMutation } from "@/lib/store/workspace-api";

jest.mock("@/lib/store/workspace-api", () => ({
  ...jest.requireActual("@/lib/store/resources"),
  useListQuery: jest.fn(), useGetQuery: jest.fn(), useCreateMutation: jest.fn(),
  useUpdateMutation: jest.fn(), useRemoveMutation: jest.fn(), useSendInvitationMutation: jest.fn(),
}));

const create = jest.fn();
const remove = jest.fn();
const refetch = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useListQuery).mockReturnValue({
    data: { data: [{ id: "org-1", name: "Studio" }], meta: { page: 1, limit: 20, total: 1 } },
    refetch,
  } as unknown as ReturnType<typeof useListQuery>);
  jest.mocked(useCreateMutation).mockReturnValue([create, { isLoading: false }] as unknown as ReturnType<typeof useCreateMutation>);
  jest.mocked(useRemoveMutation).mockReturnValue([remove, { isLoading: false }] as unknown as ReturnType<typeof useRemoveMutation>);
  jest.mocked(useUpdateMutation).mockReturnValue([jest.fn(), { isLoading: false }] as unknown as ReturnType<typeof useUpdateMutation>);
  jest.mocked(useSendInvitationMutation).mockReturnValue([jest.fn(), { isLoading: false }] as unknown as ReturnType<typeof useSendInvitationMutation>);
  jest.mocked(useGetQuery).mockReturnValue({} as ReturnType<typeof useGetQuery>);
});

it("submits a new organization and closes the form after success", async () => {
  create.mockReturnValue({ unwrap: () => Promise.resolve({ data: { id: "org-2" } }) });
  const user = userEvent.setup();
  render(<ApiWorkspace />);
  await user.click(screen.getByRole("button", { name: "Add record" }));
  await user.type(screen.getByLabelText("Organization name"), "North");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.getByText("Record created.")).toBeInTheDocument());
  expect(create).toHaveBeenCalledWith({ resource: "organizations", body: { name: "North" } });
  expect(screen.queryByLabelText("Organization name")).not.toBeInTheDocument();
});

it("keeps the form open when a save fails", async () => {
  create.mockReturnValue({ unwrap: () => Promise.reject({ data: { error: "Name could not be saved." } }) });
  const user = userEvent.setup();
  render(<ApiWorkspace />);
  await user.click(screen.getByRole("button", { name: "Add record" }));
  await user.type(screen.getByLabelText("Organization name"), "North");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.getByText("Name could not be saved.")).toBeInTheDocument());
  expect(screen.getByLabelText("Organization name")).toHaveValue("North");
});

it("requires confirmation before removing a record", async () => {
  remove.mockReturnValue({ unwrap: () => Promise.resolve() });
  const user = userEvent.setup();
  render(<ApiWorkspace />);
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(remove).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Confirm delete" }));
  await waitFor(() => expect(screen.getByText("Record deleted.")).toBeInTheDocument());
  expect(remove).toHaveBeenCalledWith({ resource: "organizations", id: "org-1" });
});
