"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import AreaMapFallback from "@/components/maps/AreaMapFallback";
import type { Property } from "@/types/property";

export default function PropertyLocationMap({ property }: { property: Property }) {
    const mapContainer = useRef<HTMLDivElement>(null);
    const map = useRef<mapboxgl.Map | null>(null);
    const popupRef = useRef<mapboxgl.Popup | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Disusun dari elemen DOM, bukan string HTML, karena nama kos berasal dari pemilik.
    const createPopup = (p: Property) => {
        const root = document.createElement("div");
        root.className = "popup-property";
        const frame = document.createElement("div");
        frame.className = "img-style";
        const image = Object.assign(document.createElement("img"), { src: p.imgSrc, width: 120, height: 120, alt: p.title });
        frame.append(image);
        const content = document.createElement("div");
        content.className = "content";
        const area = Object.assign(document.createElement("p"), { className: "text-caption-1 mb_4", textContent: p.address });
        const title = Object.assign(document.createElement("h6"), { className: "mb_12 line-clamp-1", textContent: p.title });
        const size = Object.assign(document.createElement("p"), { className: "text-caption-1", textContent: p.areaM2 ? `Kamar ${p.areaM2} m²` : "Ukuran kamar belum diketahui" });
        content.append(area, title, size);
        root.append(frame, content);
        return root;
    };

    const showPopup = (p: Property) => {
        const coords = p.coordinates;

        // Move map to property
        map.current?.flyTo({
            center: coords,
            zoom: 14,
            speed: 1.2,
            essential: true,
        });

        // Show popup
        popupRef.current?.remove();
        popupRef.current = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            anchor: "bottom",
            offset: [0, -30],
        })
            .setLngLat(coords)
            .setDOMContent(createPopup(p))
            .addTo(map.current!);
    };

    useEffect(() => {
        const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
        if (!accessToken) {
            setError("Missing Mapbox access token.");
            return;
        }

        if (!mapContainer.current || map.current) return;

        try {
            mapboxgl.accessToken = accessToken;
            map.current = new mapboxgl.Map({
                container: mapContainer.current,
                style: "mapbox://styles/mapbox/light-v10",
                center: property.coordinates,
                zoom: 13,
                cooperativeGestures: true,
            });

            const coords = property.coordinates;
            const markerEl = document.createElement("div");
            markerEl.className = "office-marker active"; 
            markerEl.innerHTML = `<i class="icon-HouseLine"></i>`;

            new mapboxgl.Marker(markerEl).setLngLat(coords).addTo(map.current!);

            markerEl.addEventListener("click", () => {
                document
                    .querySelectorAll(".office-marker")
                    .forEach((m) => m.classList.remove("active"));
                markerEl.classList.add("active");
                showPopup(property);
            });

            // Show popup & move map to this property
            showPopup(property);

            map.current.on("click", (e) => {
                const target = e.originalEvent.target as HTMLElement;
                if (!target.closest(".office-marker")) {
                    popupRef.current?.remove();
                    popupRef.current = null;
                    document
                        .querySelectorAll(".office-marker")
                        .forEach((m) => m.classList.remove("active"));
                }
            });

            // Controls
            map.current.addControl(
                new mapboxgl.NavigationControl(),
                "top-right"
            );
            map.current.addControl(
                new mapboxgl.FullscreenControl(),
                "top-right"
            );
            map.current.addControl(
                new mapboxgl.GeolocateControl({
                    positionOptions: { enableHighAccuracy: true },
                    trackUserLocation: true,
                    showUserHeading: true,
                }),
                "top-right"
            );

            map.current.on("error", (e) => {
                console.error("Mapbox error:", e);
                setError("Map load error.");
            });
        } catch (err) {
            console.error("Map init error:", err);
            setError("Map init failed.");
        }

        return () => {
            map.current?.remove();
            map.current = null;
        };
    }, [property]);

    if (error) return <AreaMapFallback coordinates={property.coordinates} showMarker />;
    return <div ref={mapContainer} className="map-container" />;
}
