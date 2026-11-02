import type { Metadata } from "next";
import { ManageConsole } from "@/components/manage-console";

export const metadata: Metadata = {
  title: "Booking review",
  robots: { index: false, follow: false }
};

export default function ManagePage() {
  return <ManageConsole />;
}
