import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./styles/style.css";
import "./styles/workspace.css";
import "./styles/visits.css";
import "./styles/booking.css";
import "./styles/shell.css";
export const metadata: Metadata = {
  title: "InfiDental | Practice workspace",
  description: "Client-side dental practice management demo",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
