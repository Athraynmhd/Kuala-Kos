import { useEffect, useState } from "react";
import type { components } from "@/types/api";
export { safeNext, loginHref } from "./safe-next";

export type User = components["schemas"]["User"];

/** Hasil permintaan ke API: detail galat dari problem+json bila gagal. */
export type Result<T> = { ok: true; status: number; data: T } | { ok: false; status: number; detail: string };

/**
 * Permintaan dari browser ke API lewat origin yang sama. Cookie session HttpOnly ikut otomatis;
 * header Origin dikirim browser dan diperiksa API (anti-CSRF).
 */
export async function send<T = unknown>(method: string, path: string, body?: unknown): Promise<Result<T>> {
    try {
        const response = await fetch(`/api/v1${path}`, {
            method,
            credentials: "same-origin",
            headers: body === undefined ? undefined : { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const text = await response.text();
        const data = text ? JSON.parse(text) : undefined;
        if (response.ok) return { ok: true, status: response.status, data: data as T };
        const detail = response.status === 429 ? "Terlalu banyak percobaan. Coba lagi beberapa menit lagi."
            : data?.detail || "Terjadi kesalahan. Silakan coba lagi.";
        return { ok: false, status: response.status, detail };
    } catch {
        return { ok: false, status: 0, detail: "Tidak dapat terhubung. Periksa koneksi Anda." };
    }
}

/** Pengguna yang sedang masuk: undefined saat memuat, null bila belum masuk. */
export function useMe() {
    const [me, setMe] = useState<User | null | undefined>(undefined);
    useEffect(() => {
        let active = true;
        send<User>("GET", "/me").then(result => { if (active) setMe(result.ok ? result.data : null); });
        return () => { active = false; };
    }, []);
    return [me, setMe] as const;
}

