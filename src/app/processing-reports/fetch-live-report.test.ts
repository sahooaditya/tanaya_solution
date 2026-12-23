import { fetchLiveReport } from "./live-data";

const originalFetch = Object.getOwnPropertyDescriptor(globalThis, "fetch");
const originalTimeout = Object.getOwnPropertyDescriptor(AbortSignal, "timeout");
const fetchMock = jest.fn();

beforeAll(() => {
  Object.defineProperty(globalThis, "fetch", { configurable: true, writable: true, value: fetchMock });
  Object.defineProperty(AbortSignal, "timeout", { configurable: true, value: () => undefined });
});

afterAll(() => {
  if (originalFetch) Object.defineProperty(globalThis, "fetch", originalFetch);
  else Reflect.deleteProperty(globalThis, "fetch");
  if (originalTimeout) Object.defineProperty(AbortSignal, "timeout", originalTimeout);
  else Reflect.deleteProperty(AbortSignal, "timeout");
});

beforeEach(() => fetchMock.mockReset());

it("collects every page before building the report", async () => {
  fetchMock.mockImplementation(async (url: string) => {
    const request = new URL(url);
    const resource = request.pathname.split("/").pop();
    const page = request.searchParams.get("page");
    const data = resource === "organizations" ? [{ id: "o1", name: "Studio" }] :
      resource === "projects" ? [{ id: "p1", name: "Launch", organizationId: "o1" }] :
      page === "1" ? [{ id: "t1", title: "Draft", projectId: "p1", status: "todo" }] :
        [{ id: "t2", title: "Review", projectId: "p1", status: "done" }];
    return { ok: true, json: async () => ({ data, meta: { total: resource === "tasks" ? 2 : 1 } }) };
  });
  const result = await fetchLiveReport();
  expect(result?.report.summary).toMatchObject({ total_tasks: 2, completed: 1, open_tasks: 1 });
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it("returns null when the API is unavailable", async () => {
  fetchMock.mockResolvedValue({ ok: false });
  expect(await fetchLiveReport()).toBeNull();
});

it("returns null for an incomplete paginated response", async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [], meta: { total: 1 } }) });
  expect(await fetchLiveReport()).toBeNull();
});
