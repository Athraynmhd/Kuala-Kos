import type { Metadata } from "next";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PropertyEditor from "@/components/owner/PropertyEditor";

export const metadata: Metadata = { title: "Kelola Kos | Kuala Kos", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <DashboardLayout><PropertyEditor id={/^\d{1,18}$/.test(id) ? id : "baru"} /></DashboardLayout>;
}
