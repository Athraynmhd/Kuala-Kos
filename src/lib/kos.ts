import type { Availability, Property } from "@/types/property";

export const formatRupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency", currency: "IDR", maximumFractionDigits: 0,
    }).format(value);

export const areaCenter: [number, number] = [95.366, 5.568];

export type RentPeriod = "monthly" | "sixMonths" | "yearly";
export const periodLabels: Record<RentPeriod, string> = { monthly: "Bulanan", sixMonths: "6 Bulan", yearly: "Tahunan" };
export const periodSuffix: Record<RentPeriod, string> = { monthly: "bulan", sixMonths: "6 bulan", yearly: "tahun" };
export const periodMonths: Record<RentPeriod, number> = { monthly: 1, sixMonths: 6, yearly: 12 };
export function periodPrice(property: Pick<Property, "prices">, period: RentPeriod): number | undefined {
    return property.prices[period];
}

export const availabilityLabels: Record<Availability["status"], string> = {
    available: "Kamar tersedia",
    full: "Kamar penuh",
    needs_confirmation: "Perlu konfirmasi",
    unknown: "Cek ketersediaan",
};

export const formatDate = (iso: string) =>
    new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));

/** Contoh: "Dikonfirmasi 20 November 2026". */
export const confirmedLabel = (availability: Availability) =>
    availability.confirmedAt ? `Dikonfirmasi ${formatDate(availability.confirmedAt)}` : "Belum pernah dikonfirmasi";
