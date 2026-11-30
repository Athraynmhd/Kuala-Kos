import type { Metadata } from "next";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AccountPanel from "@/components/auth/AccountPanel";

export const metadata: Metadata = { title: "Akun Saya | Kuala Kos", robots: { index: false } };

export default function Page() {
    return <DashboardLayout><AccountPanel /></DashboardLayout>;
}
