"use client";
import KosCard from "@/components/kos/KosCard";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";
import Pagination from "@/components/ui/Pagination";
import KosSearchFilters from "@/components/kos/KosSearchFilters";
import KosMap, { type KosMapPoint } from "@/components/maps/KosMap";
import KosSelect from "@/components/ui/KosSelect";
import { activeKosFilters, defaultKosFilters, readKosFilters, writeKosFilters, type KosFilters } from "@/lib/kos-search";
import { sortOptions, toApiQuery, type SortOption } from "@/lib/kos-api";
import { api, fromCard, listingHref, type ListingPage, type MapPoint } from "@/lib/api";
import filterStyles from "@/components/kos/KosSearchFilters.module.css";

const itemPerPage = 9;
type Result = { items: ReturnType<typeof fromCard>[]; total: number; points: KosMapPoint[] };
const empty: Result = { items: [], total: 0, points: [] };

export default function KosListing() {
    const [filters, setFilters] = useState(defaultKosFilters);
    const [sortingOption, setSortingOption] = useState<SortOption>("Direkomendasikan");
    const [page, setPage] = useState(1);
    const [loaded, setLoaded] = useState(false);
    const [result, setResult] = useState<Result>(empty);
    const [state, setState] = useState<"loading" | "ready" | "error">("loading");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const readUrl = () => {
            const query = new URLSearchParams(window.location.search);
            setFilters(readKosFilters(query));
            const sort = query.get("sort");
            setSortingOption(sortOptions.find(option => option === sort) ?? "Direkomendasikan");
            setPage(Math.max(1, Number.parseInt(query.get("page") ?? "1", 10) || 1));
            setLoaded(true);
        };
        readUrl();
        window.addEventListener("popstate", readUrl);
        return () => window.removeEventListener("popstate", readUrl);
    }, []);

    useEffect(() => {
        if (!loaded) return;
        const query = writeKosFilters(filters);
        if (sortingOption !== "Direkomendasikan") query.set("sort", sortingOption);
        if (page > 1) query.set("page", String(page));
        const suffix = query.toString();
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${suffix ? `?${suffix}` : ""}${window.location.hash}`);
    }, [filters, sortingOption, page, loaded]);

    // Daftar dan peta memakai filter yang sama dari API (PRD F-05).
    useEffect(() => {
        if (!loaded) return;
        const query = toApiQuery(filters, sortingOption, page, itemPerPage);
        if (!query) { setResult(empty); setState("ready"); return; }
        const mapQuery = new URLSearchParams(query);
        ["sort", "page", "per_page"].forEach(key => mapQuery.delete(key));
        const controller = new AbortController();
        setState("loading");
        Promise.all([
            api<ListingPage>(`/listings?${query}`, { signal: controller.signal }),
            api<{ items: MapPoint[] }>(`/listings/map?${mapQuery}`, { signal: controller.signal }),
        ]).then(([list, map]) => {
            setResult({
                items: list.items.map(card => fromCard(card, filters.period)),
                total: list.total,
                points: map.items.map(point => ({
                    id: point.id, href: listingHref(point.id, point.slug), title: point.name, area: point.area_name,
                    price: point.price, imgSrc: point.photo ?? "/images/kos/home-home-1.jpg", coordinates: [point.location.lng, point.location.lat],
                })),
            });
            setState("ready");
        }).catch(error => { if (!controller.signal.aborted) { console.error(error); setState("error"); } });
        return () => controller.abort();
    }, [filters, sortingOption, page, loaded, attempt]);

    const updateFilters = (next: KosFilters) => { setFilters(next); setPage(1); };
    const activeFilters = useMemo(() => activeKosFilters(filters), [filters]);
    const lastPage = Math.max(1, Math.ceil(result.total / itemPerPage));
    useEffect(() => { if (state === "ready" && page > lastPage) setPage(lastPage); }, [state, page, lastPage]);
    const status = state === "loading" ? "Memuat kos…" : state === "error" ? "Data kos belum dapat dimuat." : undefined;

    return (
        <>
            <div className="flat-map">
                <div className="mapbox-3">
                    <KosMap points={result.points} period={filters.period} status={status} areaActive={Boolean(filters.bbox)} onSearchArea={bbox => updateFilters({ ...filters, bbox })} />
                </div>
                <div className="tf-container">
                    <KosSearchFilters filters={filters} onChange={updateFilters} onSearch={() => {
                        document.querySelector(".section-properties")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }} />
                </div>
            </div>
            <div className="section-properties tf-spacing-1" style={{ scrollMarginTop: 100 }}>
                <div className="tf-container">
                    <div className="box-title mb_40">
                        <div>
                            <ul className="breadcrumb style-1 text-button fw-4 mb_4">
                                <li>
                                    <Link href="/">
                                        Beranda
                                    </Link>
                                </li>
                                <li>Daftar Kos</li>
                            </ul>
                            <h4>Daftar Kos</h4><p>Temukan kos sesuai lokasi, fasilitas, dan biaya sewa Anda.</p>
                        </div>
                        <div className="right d-flex gap_12">
                            <div style={{minWidth: 195}}><KosSelect label="Urutkan Kos" hideLabel value={sortingOption} onChange={(value) => {setSortingOption(value as SortOption);setPage(1);}} options={[...sortOptions]} /></div>
                        </div>
                    </div>
                    <p className={filterStyles.resultCount} role="status" aria-busy={state === "loading"}>{state === "loading" ? "Memuat kos…" : state === "error" ? "Data kos belum dapat dimuat." : `${result.total} kos ditemukan${activeFilters.length ? ` dengan ${activeFilters.length} filter aktif` : ""}`}</p>
                    {activeFilters.length > 0 && <div className={filterStyles.summary} aria-label="Filter aktif">
                        {activeFilters.map((item) => <button type="button" key={item.feature ?? item.key} className={filterStyles.chip} aria-label={`Hapus filter ${item.label}`} onClick={() => updateFilters(item.key === "period" ? { ...filters, period: "monthly", budget: "Semua Harga", minPrice: null, maxPrice: null } : { ...filters, [item.key]: item.feature ? filters.features.filter((feature) => feature !== item.feature) : defaultKosFilters[item.key] })}>{item.label} <span aria-hidden="true">&#215;</span></button>)}
                        <button type="button" className={filterStyles.reset} onClick={() => updateFilters({ ...defaultKosFilters, features: [] })}>Atur Ulang</button>
                    </div>}
                    {state === "error" && <p>Periksa koneksi Anda lalu <button type="button" className="tf-btn btn-border btn-px-24" onClick={() => setAttempt(value => value + 1)}>Coba lagi</button></p>}
                    {state === "ready" && result.total === 0 && <p role="status">Belum ada kos yang sesuai. Coba ubah lokasi, harga, atau fasilitas pilihan Anda{activeFilters.length ? ", atau hapus beberapa filter" : ""}.</p>}
                    <div className="tf-grid-layout lg-col-3 md-col-2" style={{ opacity: state === "loading" ? 0.5 : 1 }}>
                        {result.items.map(property => <KosCard key={property.id} property={property} period={filters.period} />)}
                    </div>

                    <div className="d-flex justify-content-center">
                        <Pagination
                            currentPage={Math.min(page, lastPage)}
                            setPage={setPage}
                            itemLength={result.total}
                            itemPerPage={itemPerPage}
                        />
                    </div>
                </div>
            </div>
        </>
    );
}
