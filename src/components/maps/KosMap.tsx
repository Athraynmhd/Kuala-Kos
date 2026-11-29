"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Map as LeafletMap, Marker, TileLayer } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { areaCenter, formatRupiah, periodSuffix, type RentPeriod } from "@/lib/kos";
import styles from "@/components/maps/KosMap.module.css";
import { addMapTiles } from "@/lib/map-tiles";

export type KosMapPoint = { id: number; href: string; title: string; area: string; price: number; imgSrc: string; coordinates: [number, number] };

/** Rp650rb, Rp1,2jt */
const shortPrice = (value: number) => value >= 1_000_000
    ? `Rp${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`
    : `Rp${Math.round(value / 1000)}rb`;

type Props = {
    points: KosMapPoint[];
    period?: RentPeriod;
    searchOverlay?: boolean;
    emptyLabel?: string;
    /** Bila diisi, peta menampilkan tombol "Cari di area ini" setelah digeser. */
    onSearchArea?: (bbox: string) => void;
    /** Filter area peta sedang aktif: tampilan peta tidak disesuaikan ulang ke hasil. */
    areaActive?: boolean;
    status?: string;
};

export default function KosMap({ points, period = "monthly", searchOverlay = true, emptyLabel = "Tidak ada lokasi kos yang sesuai filter.", onSearchArea, areaActive = false, status }: Props) {
    const container = useRef<HTMLDivElement>(null);
    const map = useRef<LeafletMap | null>(null);
    const library = useRef<typeof import("leaflet") | null>(null);
    const tiles = useRef<TileLayer | null>(null);
    const programmaticMove = useRef(false);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState(false);
    const [tileError, setTileError] = useState(false);
    const [moved, setMoved] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let resizeObserver: ResizeObserver | undefined;
        (async () => {
            const leaflet = await import("leaflet");
            await import("leaflet.markercluster");
            // Plugin klaster menempel ke objek Leaflet global, bukan ke namespace modul hasil import().
            const L = (window as unknown as { L?: typeof leaflet }).L ?? leaflet;
            if (cancelled || !container.current) return;
            library.current = L;
            const instance = L.map(container.current, { scrollWheelZoom: false, zoomControl: false })
                .setView([areaCenter[1], areaCenter[0]], 13);
            map.current = instance;
            L.control.zoom({ position: "topright", zoomInTitle: "Perbesar peta", zoomOutTitle: "Perkecil peta" }).addTo(instance);
            tiles.current = addMapTiles(L, instance, setTileError);
            instance.on("moveend", () => { if (!programmaticMove.current) setMoved(true); });
            resizeObserver = new ResizeObserver(() => instance.invalidateSize({ pan: false }));
            resizeObserver.observe(container.current);
            setReady(true);
        })().catch(() => { if (!cancelled) setError(true); });
        return () => {
            cancelled = true;
            resizeObserver?.disconnect();
            map.current?.remove();
            map.current = null;
            tiles.current = null;
        };
    }, []);

    useEffect(() => {
        const L = library.current;
        const instance = map.current;
        if (!ready || !L || !instance) return;
        const group = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 50 }).addTo(instance);
        const markers = new Map<string, Marker>();

        for (const point of points) {
            const [longitude, latitude] = point.coordinates;
            const icon = L.divIcon({
                className: styles.marker,
                html: `<span class="${styles.pin}">${shortPrice(point.price)}</span>`,
                iconSize: [80, 32], iconAnchor: [40, 32], popupAnchor: [0, -32],
            });
            const marker = L.marker([latitude, longitude], { icon, title: point.title, alt: `Lokasi ${point.title}`, keyboard: true });
            // Popup disusun dari elemen DOM karena nama kos berasal dari pemilik.
            const content = document.createElement("div");
            content.className = styles.popup;
            const image = Object.assign(document.createElement("img"), { src: point.imgSrc, alt: point.title, width: 240, height: 120 });
            const title = Object.assign(document.createElement("h6"), { textContent: point.title });
            const area = Object.assign(document.createElement("p"), { textContent: point.area });
            const price = Object.assign(document.createElement("strong"), { textContent: `${formatRupiah(point.price)}/${periodSuffix[period]}` });
            const link = Object.assign(document.createElement("a"), { href: point.href, textContent: "Lihat Detail Kos" });
            content.append(image, title, area, price, link);
            marker.bindPopup(content, {
                maxWidth: 260, minWidth: 220,
                autoPanPaddingTopLeft: [20, searchOverlay ? 105 : 20],
                autoPanPaddingBottomRight: [20, searchOverlay ? 160 : 20],
            });
            group.addLayer(marker);
            markers.set(String(point.id), marker);
        }

        if (!areaActive) {
            programmaticMove.current = true;
            if (points.length) {
                instance.fitBounds(group.getBounds(), {
                    paddingTopLeft: [65, searchOverlay ? 130 : 65], paddingBottomRight: [65, searchOverlay ? 170 : 65],
                    maxZoom: 15, animate: false,
                });
            } else {
                instance.setView([areaCenter[1], areaCenter[0]], 13, { animate: false });
            }
            // Tanpa animasi, moveend terjadi selama pemanggilan di atas.
            programmaticMove.current = false;
            setMoved(false);
        }
        // Arahkan kursor ke kartu: buka popup bila penandanya tidak sedang tergabung dalam klaster.
        const showCardLocation = (event: Event) => {
            if (!(event.target instanceof Element)) return;
            const card = event.target.closest<HTMLElement>(".card-house[data-id]");
            if (!card) return;
            if (event instanceof MouseEvent && event.relatedTarget instanceof Node && card.contains(event.relatedTarget)) return;
            const marker = markers.get(card.dataset.id ?? "");
            if (marker && group.getVisibleParent(marker) === marker) marker.openPopup();
        };
        document.addEventListener("mouseover", showCardLocation);
        document.addEventListener("focusin", showCardLocation);
        return () => {
            document.removeEventListener("mouseover", showCardLocation);
            document.removeEventListener("focusin", showCardLocation);
            group.clearLayers();
            group.remove();
        };
    }, [points, ready, searchOverlay, period, areaActive]);

    const searchArea = () => {
        const bounds = map.current?.getBounds();
        if (!bounds || !onSearchArea) return;
        onSearchArea([bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].map(value => value.toFixed(5)).join(","));
        setMoved(false);
    };

    const caption = error ? "Peta belum dapat dimuat. Silakan muat ulang halaman."
        : tileError ? <>Sebagian peta belum dapat dimuat. <button type="button" className={styles.retry} onClick={() => tiles.current?.redraw()}>Coba lagi</button></>
            : status ?? (points.length === 0 ? emptyLabel : null);

    return (
        <div className={styles.wrapper} style={{"--map-caption-top": searchOverlay ? "106px" : "16px", "--map-control-top": searchOverlay ? "100px" : "10px"} as CSSProperties}>
            <div ref={container} className={styles.map} aria-label="Peta pilihan kos di Banda Aceh dan sekitarnya" />
            {caption && <div className={styles.caption} role="status">{caption}</div>}
            {onSearchArea && moved && ready && <button type="button" className={styles.searchArea} onClick={searchArea}>Cari di area ini</button>}
        </div>
    );
}
