// @jest-environment node
import { makeStore } from "./store";
import { resources, workspaceApi } from "./workspace-api";

describe("workspace API store", () => {
  it("registers the query and mutation endpoints", () => {
    expect(Object.keys(workspaceApi.endpoints)).toEqual(
      expect.arrayContaining(["list", "get", "create", "update", "remove"]),
    );
    expect(resources).toHaveLength(8);
  });
  it("creates independent stores", () => {
    const first = makeStore();
    const second = makeStore();
    expect(first).not.toBe(second);
    expect(first.getState()[workspaceApi.reducerPath].queries).toEqual({});
  });
});
