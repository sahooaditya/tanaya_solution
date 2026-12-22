import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { resources, type Resource, type WritableResource } from "./resources";
export { resources, type Resource, type WritableResource } from "./resources";

export type ResourceRecord = { id: string; [field: string]: string | undefined };
export type ResourceInput = Record<string, string>;
export type ListArgs = {
  resource: Resource;
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  organizationId?: string;
  projectId?: string;
  taskId?: string;
};
export type ListResponse = {
  data: ResourceRecord[];
  meta: { page: number; limit: number; total: number };
};
type ItemResponse = { data: ResourceRecord };
type ItemArgs = { resource: Resource; id: string };
type CreateArgs = { resource: WritableResource; body: ResourceInput };
type UpdateArgs = CreateArgs & { id: string };
type RemoveArgs = { resource: WritableResource; id: string };

export const workspaceApi = createApi({
  reducerPath: "workspaceApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api/v1/", timeout: 10000 }),
  tagTypes: [...resources],
  endpoints: (build) => ({
    list: build.query<ListResponse, ListArgs>({
      query: ({ resource, ...params }) => ({ url: resource, params }),
      providesTags: (_result, _error, { resource }) => [resource],
    }),
    get: build.query<ItemResponse, ItemArgs>({
      query: ({ resource, id }) => `${resource}/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, { resource }) => [resource],
    }),
    create: build.mutation<ItemResponse, CreateArgs>({
      query: ({ resource, body }) => ({ url: resource, method: "POST", body }),
      invalidatesTags: (_result, error, { resource }) => (error ? [] : [resource, "activity"]),
    }),
    update: build.mutation<ItemResponse, UpdateArgs>({
      query: ({ resource, id, body }) => ({
        url: `${resource}/${encodeURIComponent(id)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { resource }) => (error ? [] : [resource, "activity"]),
    }),
    remove: build.mutation<void, RemoveArgs>({
      query: ({ resource, id }) => ({
        url: `${resource}/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, { resource }) => (error ? [] : [resource, "activity"]),
    }),
    sendInvitation: build.mutation<{ data: { id: string; deliveryStatus: string } }, string>({
      query: (id) => ({ url: `invitations/${encodeURIComponent(id)}/send`, method: "POST" }),
      invalidatesTags: ["invitations"],
    }),
  }),
});

export const {
  useListQuery,
  useGetQuery,
  useCreateMutation,
  useUpdateMutation,
  useRemoveMutation,
  useSendInvitationMutation,
} = workspaceApi;
