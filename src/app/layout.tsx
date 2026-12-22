import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StoreProvider } from "@/lib/store/StoreProvider";
import "./globals.css";
import "./theme.css";

export const metadata: Metadata = {
  title: "WorkSphere",
  description: "Project management workspace",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
