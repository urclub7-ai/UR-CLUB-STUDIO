import type { Metadata } from "next";
import "./game-hub.css";

export const metadata: Metadata = {
  title: "Private Workspace",
  description: "Private Project Hub",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function GameHubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
