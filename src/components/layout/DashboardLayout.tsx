import SiteHeader from "@/components/layout/SiteHeader";

/** Tata letak kerja untuk pemilik dan admin: header situs tanpa banner dan footer. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return <div id="wrapper" className="clearfix"><SiteHeader />{children}</div>;
}
