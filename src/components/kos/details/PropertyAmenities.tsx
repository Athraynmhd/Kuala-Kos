import type { Property } from "@/types/property";

export default function PropertyAmenities({ property }: { property: Property }) {
    const groups = [
        { title: "Fasilitas Kamar", items: [...(property.bathroomType === "Dalam" ? ["Kamar Mandi Dalam"] : []), ...property.roomFacilities] },
        { title: "Fasilitas Bersama", items: property.sharedFacilities },
        { title: "Aturan dan Akses", items: property.rules },
    ];
    const visible = groups.filter(group => group.items.length > 0);
    return <><h5 className="properties-title mb_20">Fasilitas Kos</h5><div className="tf-grid-layout md-col-3">{visible.map(group => <div className="col-utility" key={group.title}>
        <h6 className="mb_16">{group.title}</h6>{group.items.map(item => <div className="item d-flex justify-content-between" key={item}><div className="d-flex align-items-center gap_8 text-body-default text_primary-color"><i className={item === "Wi-Fi" ? "icon-WifiHigh" : "icon-HouseSimple"} />{item}</div><span className="text-button text_primary-color">Ada</span></div>)}
    </div>)}</div>{visible.length === 0 && <p>Informasi fasilitas belum tersedia.</p>}</>;
}
