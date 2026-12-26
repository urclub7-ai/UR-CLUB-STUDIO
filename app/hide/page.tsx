import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Workspace",
  robots: {
    index: false,
    follow: false,
  },
};

export default function HideRedirectPage() {
  redirect("/game-hub");
}
