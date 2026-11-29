import type { Property } from "@/types/property";

const icons: Record<string, string> = { campus: "icon-BuildingOffice", hospital: "icon-Lifebuoy" };
const distance = (meters: number) => meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;

export default function NearbyPlaces({ places }: { places: NonNullable<Property["nearby"]> }) {
    return <>
        <h5 className="properties-title mb_8">Tempat Terdekat</h5>
        <p className="text-body-2 mb_20">Jarak garis lurus dari titik perkiraan kos, bukan jarak tempuh.</p>
        <ul className="d-grid gap_12">{places.map(place => <li key={place.name} className="d-flex justify-content-between gap_16">
            <span className="d-flex align-items-center gap_8 text_primary-color"><i className={icons[place.category] ?? "icon-MapPin"} aria-hidden="true" />{place.name}</span>
            <strong>{distance(place.distanceM)}</strong>
        </li>)}</ul>
    </>;
}
