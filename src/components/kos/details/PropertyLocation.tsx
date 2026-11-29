import PropertyLocationMap from "@/components/maps/PropertyLocationMap";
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
                <PropertyLocationMap property={property} />
            </div>
        </>
    );
}
