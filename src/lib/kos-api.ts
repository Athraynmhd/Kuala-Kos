// Penghubung ke kuala-kos-api. Hanya `import type` di sini agar berkas bisa dijalankan Node apa adanya (uji kesetaraan).
import type { KosFilters } from "./kos-search";
import type { RentPeriod } from "./kos";

export const sortOptions = ["Direkomendasikan", "Harga Terendah", "Harga Tertinggi"] as const;
export type SortOption = (typeof sortOptions)[number];

const apiSort: Record<SortOption, string> = { "Direkomendasikan": "recommended", "Harga Terendah": "price_asc", "Harga Tertinggi": "price_desc" };
export const apiPeriod: Record<RentPeriod, string> = { monthly: "monthly", sixMonths: "six_months", yearly: "yearly" };

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Menerjemahkan filter tampilan ke query API. Mengembalikan null bila batas harga saling bertentangan,
 * sehingga hasilnya pasti kosong tanpa perlu bertanya ke API.
 */
export function toApiQuery(filters: KosFilters, sort: SortOption = "Direkomendasikan", page = 1, perPage = 9): URLSearchParams | null {
    const query = new URLSearchParams();
    const keyword = filters.keyword.trim();
    if (keyword) query.set("q", keyword.slice(0, 100));
    if (filters.city !== "Semua Lokasi") query.set("area", slugify(filters.city));
    if (filters.kosType === "Kos Putra") query.set("gender", "putra");
    if (filters.kosType === "Kos Putri") query.set("gender", "putri");
    query.set("period", apiPeriod[filters.period]);

    const mins = [filters.minPrice], maxes = [filters.maxPrice];
    const limit = Number(filters.budget.replace(/[^0-9]/g, ""));
    if (limit && filters.budget.startsWith("Di atas")) mins.push(limit + 1);
    else if (limit) maxes.push(limit);
    const min = Math.max(...mins.filter((value): value is number => value !== null));
    const max = Math.min(...maxes.filter((value): value is number => value !== null));
    if (Number.isFinite(min) && Number.isFinite(max) && min > max) return null;
    if (Number.isFinite(min)) query.set("min_price", String(min));
    if (Number.isFinite(max)) query.set("max_price", String(max));

    if (filters.bathroomType === "Dalam") query.set("bathroom", "inside");
    if (filters.bathroomType === "Luar/Bersama") query.set("bathroom", "shared");
    if (filters.electricity === "Termasuk Sewa") query.set("electricity", "included");
    if (filters.electricity === "Bayar Terpisah") query.set("electricity", "separate");
    if (filters.minArea) query.set("min_area", String(filters.minArea));
    if (filters.availableOnly) query.set("available", "1");
    filters.features.forEach(feature => query.append("amenity", feature));
    if (filters.bbox) query.set("bbox", filters.bbox);
    query.set("sort", apiSort[sort]);
    query.set("page", String(page));
    query.set("per_page", String(perPage));
    return query;
}
