import type { Metadata } from "next";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import SiteLayout from "@/components/layout/SiteLayout";
import PropertyDetails from "@/components/kos/details/PropertyDetails";
import RelatedProperties from "@/components/kos/details/RelatedProperties";
import { api, ApiError, fromDetail, listingsOrEmpty, revalidate, type ListingDetail } from "@/lib/api";
import { formatRupiah } from "@/lib/kos";

type PageProps = { params: Promise<{ slug: string }> };

// Alamat berbentuk "{slug}-{id}"; cukup ID-nya yang menentukan kos.
const loadListing = cache(async (param: string) => {
    const id = /(?:^|-)(\d{1,18})$/.exec(param)?.[1];
    if (!id) notFound();
    try {
        return fromDetail(await api<ListingDetail>(`/listings/${id}`, revalidate));
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) notFound();
        throw error;
    }
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const property = await loadListing((await params).slug);
    const price = property.prices.monthly;
    const description = `${property.categories} di ${property.address}${price ? `, mulai ${formatRupiah(price)}/bulan` : ""}. Lihat fasilitas, biaya, dan ketersediaan kamar.`;
    return {
        title: `${property.title} | Kuala Kos`,
        description,
        alternates: { canonical: property.href },
        openGraph: { title: property.title, description, url: property.href, images: [property.imgSrc] },
    };
}

export default async function Page({ params }: PageProps) {
    const { slug } = await params;
    const property = await loadListing(slug);
    if (`/kos/${slug}` !== property.href) permanentRedirect(property.href);
    const related = (await listingsOrEmpty(`area=${property.areaSlug}&per_page=7`)).filter(item => item.id !== property.id).slice(0, 6);
    return (
        <SiteLayout>
            <PropertyDetails property={property} />
            {related.length > 0 && <RelatedProperties properties={related} />}
        </SiteLayout>
    );
}
