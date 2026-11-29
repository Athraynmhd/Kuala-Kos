import type { Metadata } from "next";
import SiteLayout from "@/components/layout/SiteLayout";
import PageHeading from "@/components/ui/PageHeading";
import OwnerDashboard from "@/components/owner/OwnerDashboard";

export const metadata: Metadata = { title: "Dasbor Pemilik | Kuala Kos", robots: { index: false } };

export default function Page() {
    return <SiteLayout><PageHeading title="Dasbor Pemilik" /><OwnerDashboard /></SiteLayout>;
}
