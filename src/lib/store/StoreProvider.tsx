"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "./store";
import { workspaceApi, resources, type Resource } from "./workspace-api";

export function WorkspaceLiveUpdates({ store }: { store: AppStore }) {
  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const stream = new EventSource("/api/v1/events");
    const refresh = () => store.dispatch(workspaceApi.util.invalidateTags([...resources]));
    const changed = (event: MessageEvent<string>) => {
      try {
        const data = JSON.parse(event.data) as { resource?: Resource };
        if (data.resource && resources.includes(data.resource)) {
          store.dispatch(workspaceApi.util.invalidateTags([data.resource, "activity"]));
        }
      } catch { refresh(); }
    };
    stream.addEventListener("open", refresh);
    stream.addEventListener("workspace-change", changed);
    return () => { stream.close(); };
  }, [store]);
  return null;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useRef<AppStore>();
  if (!store.current) store.current = makeStore();
  return <Provider store={store.current}>
    <WorkspaceLiveUpdates store={store.current}/>{children}
  </Provider>;
}
