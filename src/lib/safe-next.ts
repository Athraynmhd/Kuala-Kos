/**
 * Tujuan setelah masuk hanya boleh alamat di situs ini, agar tautan login tidak bisa dipakai
 * untuk mengalihkan pengguna ke situs lain (open redirect).
 */
export function safeNext(next: string | null | undefined, fallback = "/akun") {
    if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") || /[\u0000-\u001f]/.test(next)) return fallback;
    return next;
}

export const loginHref = (next: string) => `/login?next=${encodeURIComponent(next)}`;
