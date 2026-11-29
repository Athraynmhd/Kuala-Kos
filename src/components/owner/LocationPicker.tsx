"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { addMapTiles } from "@/lib/map-tiles";
import { areaCenter } from "@/lib/kos";

type Point = { lat: number; lng: number };

/** Ketuk peta atau geser penanda untuk memilih titik kos. Titik ini tidak ditampilkan persis ke publik. */
export default function LocationPicker({ value, onChange }: { value: Point | null; onChange: (p: Point) => void }) {
    const node = useRef<HTMLDivElement>(null);
    const map = useRef<LeafletMap | null>(null);
    const marker = useRef<Marker | null>(null);
    const lib = useRef<typeof import("leaflet") | null>(null);
    const change = useRef(onChange);
    change.current = onChange;
    const [message, setMessage] = useState("");
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let cancelled = false;
        import("leaflet").then(L => {
            if (cancelled || !node.current) return;
            lib.current = L;
            const start = value ?? { lat: areaCenter[1], lng: areaCenter[0] };
            const instance = L.map(node.current, { scrollWheelZoom: false }).setView([start.lat, start.lng], value ? 17 : 13);
            addMapTiles(L, instance, () => undefined);
            instance.on("click", e => change.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
            map.current = instance;
            setReady(true);
        });
        return () => { cancelled = true; map.current?.remove(); map.current = null; marker.current = null; };
        // Peta dibuat sekali; perubahan titik ditangani efek di bawah.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const L = lib.current, instance = map.current;
        if (!L || !instance || !value) return;
        if (!marker.current) {
            // Penanda buatan sendiri; ikon bawaan Leaflet tidak ikut terbundel.
            const icon = L.divIcon({ className: "", html: '<span style="display:block;width:22px;height:22px;border-radius:50%;background:#253f32;border:3px solid #fff;box-shadow:0 2px 6px #0006"></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
            marker.current = L.marker([value.lat, value.lng], { draggable: true, title: "Titik kos", keyboard: true, icon }).addTo(instance);
            marker.current.on("dragend", () => { const p = marker.current!.getLatLng(); change.current({ lat: p.lat, lng: p.lng }); });
        } else marker.current.setLatLng([value.lat, value.lng]);
    }, [value, ready]);

    return <div>
        <div ref={node} style={{ height: 320, borderRadius: 12, overflow: "hidden" }} aria-label="Peta untuk memilih titik kos" />
        <div className="d-flex flex-wrap gap_12 align-items-center mt_12">
            <button type="button" className="tf-btn btn-border btn-px-24" onClick={() => {
                if (!navigator.geolocation) return setMessage("Perangkat tidak mendukung lokasi.");
                setMessage("Mencari lokasi…");
                navigator.geolocation.getCurrentPosition(pos => {
                    const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                    change.current(p);
                    map.current?.setView([p.lat, p.lng], 17);
                    setMessage("");
                }, () => setMessage("Lokasi tidak didapat. Ketuk peta untuk memilih titik."), { enableHighAccuracy: true, timeout: 10000 });
            }}>Gunakan lokasi saya</button>
            <span role="status">{message || (value ? `Titik: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : "Ketuk peta di lokasi kos.")}</span>
        </div>
    </div>;
}
