import type { Metadata } from "next";
import DashboardLayout from "@/components/layout/DashboardLayout";
import OwnerDashboard from "@/components/owner/OwnerDashboard";

export const metadata: Metadata = { title: "Dasbor Pemilik | Kuala Kos", robots: { index: false } };

export default function Page() {
    return <DashboardLayout><OwnerDashboard /></DashboardLayout>;
}
