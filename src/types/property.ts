import type { RentPeriod } from "@/lib/kos";

export type AvailabilityStatus = "available" | "needs_confirmation" | "full" | "unknown";

export type Availability = {
    status: AvailabilityStatus;
    availableRooms?: number;
    /** ISO 8601 */
    confirmedAt?: string;
};

/** Kos dalam bentuk yang dipakai komponen. `undefined` berarti belum diketahui. */
export type Property = {
    id: number;
    slug: string;
    href: string;
    title: string;
    /** Kawasan dan kabupaten/kota, bukan alamat lengkap. */
    address: string;
    city: string;
    areaSlug: string;
    categories: "Kos Putra" | "Kos Putri";
    imgSrc: string;
    /** [longitude, latitude] titik publik yang sudah disamarkan. */
    coordinates: [number, number];
    prices: Partial<Record<RentPeriod, number>>;
    availability: Availability;
    bathroomType?: "Dalam" | "Luar/Bersama";
    electricityIncluded?: boolean;
    roomFacilities: string[];
    sharedFacilities: string[];
    rules: string[];
    description?: string;
    roomWidth?: number;
    roomLength?: number;
    areaM2?: number;
    waterIncluded?: boolean;
    deposit?: number;
    minimumMonths?: number;
    otherFees?: string;
    photos?: { url: string; category: string; width?: number | null; height?: number | null }[];
    nearby?: { name: string; category: string; distanceM: number }[];
    /** Semua tipe kamar (hanya di detail); field di atas mengikuti tipe pertama. */
    roomTypes?: RoomType[];
};

export type RoomType = {
    id: number;
    name: string;
    width?: number;
    length?: number;
    areaM2?: number;
    bathroom?: "Dalam" | "Luar/Bersama";
    electricityIncluded?: boolean;
    waterIncluded?: boolean;
    deposit?: number;
    minimumMonths?: number;
    otherFees?: string;
    prices: Partial<Record<RentPeriod, number>>;
    amenities: string[];
    availability: Availability;
};
