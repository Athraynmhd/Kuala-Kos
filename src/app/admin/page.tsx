import type { Metadata } from "next";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AdminPanel from "@/components/owner/AdminPanel";

export const metadata: Metadata = { title: "Panel Admin | Kuala Kos", robots: { index: false } };

export default function Page() {
    return <DashboardLayout><AdminPanel /></DashboardLayout>;
}
