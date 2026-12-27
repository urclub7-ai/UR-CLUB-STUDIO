import type { Metadata } from "next";
import {
  getHideSession,
  loadHideGalleryState,
  mergeGalleryItems,
} from "@/lib/hide-access";
import HideLockScreen from "@/components/hide/HideLockScreen";
import SolSantosHideGallery from "@/components/hide/SolSantosHideGallery";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sol Santos — Private Showcase",
  description: "Protected HD Visual Gallery managed by Levi",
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

export default async function HideGalleryPage() {
  const session = await getHideSession();

  if (!session) {
    return <HideLockScreen />;
  }

  const { state } = await loadHideGalleryState();
  const items = mergeGalleryItems(state, session.canEdit);

  return <SolSantosHideGallery session={session} initialItems={items} />;
}
