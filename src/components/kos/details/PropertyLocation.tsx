import KosMap from "@/components/maps/KosMap";
import type { Property } from "@/types/property";

export default function PropertyLocation({ property }: { property: Property }) {
    return (
        <>
            <h5 className="properties-title mb_20">Lokasi Kos</h5>
            <div className="heading d-flex align-items-center gap_4 text-button fw-7 text_primary-color flex-wrap mb_8">
                <i className="icon-MapPin" />{property.address}
            </div>
            <p className="mb_16">Titik di peta adalah perkiraan dalam radius sekitar 100 meter. Alamat lengkap diberikan pengelola.</p>
            <div className="wrap-map">
                <div className="map-container"><KosMap searchOverlay={false} points={[{ id: property.id, href: property.href, title: property.title, area: property.address, price: property.prices.monthly ?? 0, imgSrc: property.imgSrc, coordinates: property.coordinates }]} /></div>
            </div>
        </>
    );
}
