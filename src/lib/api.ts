import type { components } from "@/types/api";
import type { Availability, Property } from "@/types/property";
import type { RentPeriod } from "@/lib/kos";

type Schemas = components["schemas"];
export type ListingPage = Schemas["ListingPage"];
export type ListingCard = Schemas["ListingCard"];
export type ListingDetail = Schemas["ListingDetail"];
export type MapPoint = Schemas["MapPoint"];

/** Server memanggil API langsung; browser lewat rewrite `/api/v1` di next.config.ts. */
const base = () => (typeof window === "undefined" ? process.env.API_URL ?? "http://localhost:8080" : "");

export class ApiError extends Error {
    constructor(readonly status: number) {
        super(`API ${status}`);
    }
}

export async function api<T>(path: string, init?: RequestInit & { next?: { revalidate?: number } }): Promise<T> {
    const response = await fetch(`${base()}/api/v1${path}`, init);
    if (!response.ok) throw new ApiError(response.status);
    return response.json() as Promise<T>;
}

// Data katalog boleh basi paling lama satu menit di sisi server.
export const revalidate = { next: { revalidate: 60 } };

/** Untuk bagian halaman yang tidak boleh gagal total, mis. daftar kos di beranda. */
export async function listingsOrEmpty(query: string): Promise<Property[]> {
    try {
        return (await api<ListingPage>(`/listings?${query}`, revalidate)).items.map(card => fromCard(card));
    } catch {
        return [];
    }
}

const periodKey: Record<RentPeriod, keyof Schemas["RoomType"]["prices"]> = { monthly: "monthly", sixMonths: "six_months", yearly: "yearly" };
const value = <T,>(v: T | null | undefined) => v ?? undefined;
const gender = { putra: "Kos Putra", putri: "Kos Putri" } as const;
const bathroom = { inside: "Dalam", shared: "Luar/Bersama" } as const;
const placeholder = "/images/kos/home-home-1.jpg";

export const listingHref = (id: number, slug: string) => `/kos/${slug}-${id}`;

const availability = (a: Schemas["Availability"]): Availability => ({
    status: a.status, availableRooms: value(a.available_rooms), confirmedAt: value(a.confirmed_at),
});

export function fromCard(card: ListingCard, period: RentPeriod = "monthly"): Property {
    return {
        id: card.id, slug: card.slug, href: listingHref(card.id, card.slug), title: card.name,
        address: `${card.area.name}, ${card.area.regency}`, city: card.area.name, areaSlug: card.area.slug,
        categories: gender[card.gender], imgSrc: card.photo ?? placeholder,
        coordinates: [card.location.lng, card.location.lat],
        prices: { [period]: card.price }, availability: availability(card.availability),
        bathroomType: card.bathroom ? bathroom[card.bathroom] : undefined,
        electricityIncluded: value(card.electricity_included),
        roomFacilities: card.room_amenities, sharedFacilities: card.shared_amenities, rules: [],
    };
}

/** Detail memakai tipe kamar pertama; pemilihan antar tipe kamar menyusul saat ada kos dengan lebih dari satu tipe. */
export function fromDetail(d: ListingDetail): Property {
    const room = d.room_types[0];
    const prices: Property["prices"] = {};
    for (const [period, key] of Object.entries(periodKey) as [RentPeriod, keyof typeof room.prices][]) {
        if (room?.prices[key] !== undefined) prices[period] = room.prices[key];
    }
    return {
        id: d.id, slug: d.slug, href: listingHref(d.id, d.slug), title: d.name,
        address: `${d.area.name}, ${d.area.regency}`, city: d.area.name, areaSlug: d.area.slug,
        categories: gender[d.gender], imgSrc: d.photos[0]?.url ?? placeholder,
        coordinates: [d.location.lng, d.location.lat], prices, availability: availability(d.availability),
        bathroomType: room?.bathroom ? bathroom[room.bathroom] : undefined,
        electricityIncluded: value(room?.electricity_included),
        roomFacilities: room?.amenities ?? [], sharedFacilities: d.shared_amenities, rules: d.rules,
        description: d.description || undefined,
        roomWidth: value(room?.width_m), roomLength: value(room?.length_m), areaM2: value(room?.area_m2),
        waterIncluded: value(room?.water_included), deposit: value(room?.deposit),
        minimumMonths: value(room?.minimum_months), otherFees: value(room?.other_fees),
        photos: d.photos, nearby: d.nearby.map(place => ({ name: place.name, category: place.category, distanceM: place.distance_m })),
        roomTypes: d.room_types.map(r => ({
            id: r.id, name: r.name, width: value(r.width_m), length: value(r.length_m), areaM2: value(r.area_m2),
            bathroom: r.bathroom ? bathroom[r.bathroom] : undefined, electricityIncluded: value(r.electricity_included),
            waterIncluded: value(r.water_included), deposit: value(r.deposit), minimumMonths: value(r.minimum_months),
            otherFees: value(r.other_fees), amenities: r.amenities, availability: availability(r.availability),
            prices: Object.fromEntries((Object.entries(periodKey) as [RentPeriod, keyof typeof r.prices][])
                .filter(([, key]) => r.prices[key] !== undefined).map(([period, key]) => [period, r.prices[key]])),
        })),
    };
}
