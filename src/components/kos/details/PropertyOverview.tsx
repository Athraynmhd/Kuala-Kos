import type { Property } from "@/types/property";
import { formatRupiah } from "@/lib/kos";

const unknown = "Belum diketahui";
const yesNo = (value: boolean | undefined, yes: string, no: string) => value === undefined ? unknown : value ? yes : no;

export default function PropertyOverview({ property }: { property: Property }) {
    const shared = property.sharedFacilities;
    const parking = [shared.includes("Parkir Motor") && "Motor", shared.includes("Parkir Mobil") && "mobil"].filter(Boolean).join(" dan ") || "Tidak tercantum";
    const security = [shared.includes("Pagar") && "Berpagar", shared.includes("CCTV") && "CCTV", shared.includes("Penjaga Kos") && "penjaga kos"].filter(Boolean).join(", ") || "Tidak tercantum";
    const { availableRooms, status } = property.availability;
    const items = [
        ["icon-HouseSimple", "Jenis Kos", property.categories],
        ["icon-Ruler", "Ukuran Kamar", property.roomWidth && property.roomLength ? `${property.roomWidth} × ${property.roomLength} m (${property.areaM2} m²)` : unknown],
        ["icon-Shower", "Kamar Mandi", property.bathroomType === "Dalam" ? "Di dalam kamar" : property.bathroomType === "Luar/Bersama" ? "Bersama" : unknown],
        ["icon-Warehouse", "Parkir", parking],
        ["icon-HouseLine", "Kawasan", property.city],
        ["icon-Bed", "Ketersediaan", status === "unknown" ? unknown : status === "full" ? "Kamar penuh" : availableRooms ? `${availableRooms} kamar tersedia` : "Perlu konfirmasi"],
        ["icon-SecurityCamera", "Keamanan", security],
    ];
    // Biaya yang belum diisi pemilik ditampilkan "Belum diketahui", bukan dianggap gratis (PRD F-12).
    const costs = [
        ["Listrik", yesNo(property.electricityIncluded, "Termasuk sewa", "Bayar terpisah")],
        ["Air", yesNo(property.waterIncluded, "Termasuk sewa", "Bayar terpisah")],
        ["Uang jaminan", property.deposit === undefined ? unknown : property.deposit === 0 ? "Tidak ada" : formatRupiah(property.deposit)],
        ["Minimal sewa", property.minimumMonths === undefined ? unknown : `${property.minimumMonths} bulan`],
        ["Biaya lain", property.otherFees ?? unknown],
    ];
    return <>
        <h5 className="properties-title mb_20">Informasi Kamar</h5>
        <div className="wrap-overview">{items.map(([icon, label, value]) => <div className="item d-flex gap_16" key={label}><i className={`icon ${icon}`} /><div className="d-flex flex-column gap"><span className="text-body-default">{label}</span><span className="text-title fw-6 text_primary-color">{value}</span></div></div>)}</div>
        <h6 className="mb_16" style={{ marginTop: 32 }}>Rincian Biaya</h6>
        <dl className="d-grid gap_8">{costs.map(([label, value]) => <div className="d-flex justify-content-between gap_16" key={label}><dt className="text-body-default">{label}</dt><dd className={`text-title fw-6 mb-0 ${value === unknown ? "text_secondary-color" : "text_primary-color"}`}>{value}</dd></div>)}</dl>
    </>;
}
