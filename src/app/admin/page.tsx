import type { Metadata } from "next";
import SiteLayout from "@/components/layout/SiteLayout";
import PageHeading from "@/components/ui/PageHeading";
import AdminPanel from "@/components/owner/AdminPanel";

export const metadata: Metadata = { title: "Panel Admin | Kuala Kos", robots: { index: false } };

export default function Page() {
    return <SiteLayout><PageHeading title="Panel Admin" /><AdminPanel /></SiteLayout>;
}
