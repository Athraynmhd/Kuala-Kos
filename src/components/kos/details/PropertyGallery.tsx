"use client";
import Image from "next/image";
import { Gallery, Item } from "react-photoswipe-gallery";
import { useState } from "react";
import type { Property } from "@/types/property";

const categoryLabels: Record<string, string> = { front: "Depan bangunan", room: "Kamar", bathroom: "Kamar mandi", shared: "Area bersama", other: "Lainnya" };

export default function PropertyGallery({ photos, title }: { photos: NonNullable<Property["photos"]>; title: string }) {
    // API belum menyimpan ukuran foto; PhotoSwipe memakai ukuran yang terbaca setelah gambar dimuat.
    const [sizes, setSizes] = useState<Record<string, [number, number]>>({});
    if (photos.length === 0) return <p>Foto belum tersedia.</p>;
    return <Gallery options={{closeTitle:"Tutup",zoomTitle:"Perbesar atau perkecil",arrowPrevTitle:"Foto sebelumnya",arrowNextTitle:"Foto berikutnya",errorMsg:"Foto tidak dapat dimuat"}}>
        <div className="tf-grid-layout md-col-2 gap_20">{photos.map(({ url, category }, index) => {
            const [width, height] = sizes[url] ?? [photos[index].width ?? 1200, photos[index].height ?? 1200];
            const label = `${categoryLabels[category] ?? "Foto"} ${title}`;
            return <Item key={`${url}-${index}`} original={url} thumbnail={url} width={width} height={height} alt={label}>
                {({ ref, open }) => <button type="button" onClick={open} aria-label={`Buka foto ${index + 1}: ${label}`} style={{padding:0,border:0,background:"none",borderRadius:12,overflow:"hidden"}}>
                    <Image ref={ref} src={url} alt={label} width={635} height={635} sizes="(max-width: 767px) 92vw, 635px" style={{width:"100%",height:"auto",aspectRatio:"1",objectFit:"cover"}}
                        onLoad={event => { const { naturalWidth: w, naturalHeight: h } = event.currentTarget; setSizes(current => ({ ...current, [url]: [w, h] })); }} />
                </button>}
            </Item>;
        })}</div>
    </Gallery>;
}
