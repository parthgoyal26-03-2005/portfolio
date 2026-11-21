import type { Metadata } from "next";
import { ToolkitPreview } from "./ToolkitPreview";

export const metadata: Metadata = {
  title: "Toolkit Design Review",
  robots: { index: false, follow: false },
};

export default function ToolkitDesignPage() {
  return <ToolkitPreview />;
}
