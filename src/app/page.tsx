import HeroSection from "@/components/home/HeroSection";
import LocationsSection from "@/components/home/LocationsSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import FeaturedKosSection from "@/components/home/FeaturedKosSection";
import KosShowcaseSection from "@/components/home/KosShowcaseSection";
import RentalGuideSection from "@/components/home/RentalGuideSection";
import SiteLayout from "@/components/layout/SiteLayout";
import { listingsOrEmpty } from "@/lib/api";

// Beranda dibangun ulang paling lama tiap menit; bila API mati, bagian daftar kos disembunyikan.
export const revalidate = 60;

export default async function Home() {
    const properties = await listingsOrEmpty("per_page=6");
    return (
        <SiteLayout>
            <HeroSection />
            <FeaturedKosSection properties={properties} />
            <KosShowcaseSection properties={properties.slice(0, 5)} />
            <LocationsSection />
            <HowItWorksSection />
            <RentalGuideSection />
        </SiteLayout>
    );
}
