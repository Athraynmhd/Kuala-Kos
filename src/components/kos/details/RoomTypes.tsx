"use client";
import { useState } from "react";
import type { RoomType } from "@/types/property";
import { availabilityLabels, confirmedLabel, formatRupiah, periodLabels, type RentPeriod } from "@/lib/kos";

const unknown = "Belum diketahui";
const yesNo = (v: boolean | undefined, yes: string, no: string) => v === undefined ? unknown : v ? yes : no;

/** Pilihan tipe kamar (PRD F-11): harga, ukuran, biaya, fasilitas, dan stok per tipe. */
export default function RoomTypes({ rooms }: { rooms: RoomType[] }) {
    const [active, setActive] = useState(rooms[0]?.id);
    const room = rooms.find(r => r.id === active) ?? rooms[0];
    if (!room) return null;
    const rows: [string, string][] = [
        ["Ukuran", room.width && room.length ? `${room.width} × ${room.length} m (${room.areaM2} m²)` : unknown],
        ["Kamar mandi", room.bathroom === "Dalam" ? "Di dalam kamar" : room.bathroom === "Luar/Bersama" ? "Bersama" : unknown],
        ["Listrik", yesNo(room.electricityIncluded, "Termasuk sewa", "Bayar terpisah")],
        ["Air", yesNo(room.waterIncluded, "Termasuk sewa", "Bayar terpisah")],
        ["Uang jaminan", room.deposit === undefined ? unknown : room.deposit === 0 ? "Tidak ada" : formatRupiah(room.deposit)],
        ["Minimal sewa", room.minimumMonths === undefined ? unknown : `${room.minimumMonths} bulan`],
        ["Biaya lain", room.otherFees ?? unknown],
        ["Ketersediaan", `${availabilityLabels[room.availability.status]}${room.availability.availableRooms ? ` (${room.availability.availableRooms} kamar)` : ""} · ${confirmedLabel(room.availability)}`],
    ];
    return <section aria-labelledby="tipe-kamar">
        <h5 id="tipe-kamar" className="properties-title mb_16">Tipe Kamar {rooms.length > 1 && <span className="text-body-default">({rooms.length} pilihan)</span>}</h5>
        {rooms.length > 1 && <div role="tablist" aria-label="Pilih tipe kamar" className="d-flex flex-wrap gap_12 mb_20">{rooms.map(r =>
            <button key={r.id} type="button" role="tab" aria-selected={r.id === room.id} onClick={() => setActive(r.id)}
                className={`tf-btn ${r.id === room.id ? "btn-bg-1" : "btn-border"} btn-px-24`}>{r.name}</button>)}</div>}
        <div role={rooms.length > 1 ? "tabpanel" : undefined} className="tf-grid-layout md-col-2 gap_20">
            <div>
                <h6 className="mb_12">{room.name}</h6>
                <ul className="d-grid gap_8 mb_16">{(["monthly", "sixMonths", "yearly"] as RentPeriod[]).filter(p => room.prices[p] !== undefined).map(p =>
                    <li key={p}>{periodLabels[p]}: <strong>{formatRupiah(room.prices[p]!)}</strong></li>)}</ul>
                <p className="mb_8">Fasilitas kamar:</p>
                <p>{room.amenities.length ? room.amenities.join(", ") : unknown}</p>
            </div>
            <dl className="d-grid gap_8">{rows.map(([label, value]) => <div key={label} className="d-flex justify-content-between gap_16">
                <dt className="text-body-default">{label}</dt>
                <dd className={`fw-6 mb-0 text-end ${value === unknown ? "text_secondary-color" : "text_primary-color"}`}>{value}</dd>
            </div>)}</dl>
        </div>
    </section>;
}
