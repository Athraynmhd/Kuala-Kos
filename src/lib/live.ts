"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Memuat data lalu memuat ulang berkala selama tab terlihat, dan segera saat tab kembali dibuka.
 * ponytail: polling 15 detik cukup untuk antrean admin dan stok pemilik; ganti ke SSE bila butuh di bawah 1 detik.
 */
export function useLive(load: () => Promise<unknown>, intervalMs = 15000) {
    const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
    const [busy, setBusy] = useState(false);
    const loadRef = useRef(load);
    loadRef.current = load;

    const refresh = useCallback(async () => {
        setBusy(true);
        try {
            await loadRef.current();
            setUpdatedAt(new Date());
        } finally {
            setBusy(false);
        }
    }, []);

    useEffect(() => {
        refresh();
        const tick = () => { if (document.visibilityState === "visible") refresh(); };
        const timer = window.setInterval(tick, intervalMs);
        document.addEventListener("visibilitychange", tick);
        window.addEventListener("focus", tick);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", tick);
            window.removeEventListener("focus", tick);
        };
    }, [refresh, intervalMs]);

    return { updatedAt, busy, refresh };
}

const rtf = new Intl.RelativeTimeFormat("id", { numeric: "auto" });

/** "5 menit yang lalu", "kemarin", dan seterusnya. */
export function ago(iso: string | Date) {
    const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
    const steps: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
    for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
    return "baru saja";
}

export const clock = (d: Date) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Jakarta" });
