import type { Property } from "@/types/property";
export default function RoomDimensions({ property }: { property: Property }) {
    const { roomWidth: width, roomLength: length, areaM2 } = property;
    if (!width || !length) return <div><h5 className="properties-title mb_20">Ukuran Satu Kamar</h5><p className="text-body-2">Ukuran kamar belum diketahui. Tanyakan kepada pengelola.</p></div>;
    return <div><h5 className="properties-title mb_20">Ukuran Satu Kamar</h5><p className="text-body-2 mb_20">Ukuran kamar: <strong>{width} × {length} meter</strong>. Konfirmasikan pengukuran kamar dan kamar mandi kepada pengelola.</p><div style={{maxWidth:360,padding:24,border:"2px solid #c4d0c0",borderRadius:12,background:"#f3f6ef",textAlign:"center",aspectRatio:`${width}/${length}`,display:"grid",placeItems:"center"}}><div><i className="icon-Bed" style={{fontSize:40}} /><h6>Satu kamar kos</h6><p>{areaM2} m²</p></div></div></div>;
}
