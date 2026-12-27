import type { Metadata } from "next";
import SolSantosHideGallery from "@/components/hide/SolSantosHideGallery";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sol Santos — HD Visual Showcase",
  description: "Private HD Day & Night Visual Gallery for Sol Santos",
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

export default function HideGalleryPage() {
  return <SolSantosHideGallery />;
}
