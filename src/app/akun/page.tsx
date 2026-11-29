import type { Metadata } from "next";
import SiteLayout from "@/components/layout/SiteLayout";
import PageHeading from "@/components/ui/PageHeading";
import AccountPanel from "@/components/auth/AccountPanel";

export const metadata: Metadata = { title: "Akun Saya | Kuala Kos", robots: { index: false } };

export default function Page() {
    return <SiteLayout><PageHeading title="Akun Saya" /><AccountPanel /></SiteLayout>;
}
