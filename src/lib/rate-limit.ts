/**
 * Batas per klien (satu permintaan tiap `perClientMs`) agar satu pengguna tidak menghabiskan jatah semua orang,
 * ditambah batas total per detik untuk menjaga layanan pihak ketiga.
 * ponytail: memori per instance; pindah ke penyimpanan bersama bila server lebih dari satu.
 */
export function createRateLimit({ perClientMs, globalPerSecond }: { perClientMs: number; globalPerSecond: number }) {
    const lastByClient = new Map<string, number>();
    let windowStart = 0, windowCount = 0;
    return (client: string, now: number) => {
        if (now - (lastByClient.get(client) ?? -Infinity) < perClientMs) return false;
        if (now - windowStart >= 1000) { windowStart = now; windowCount = 0; }
        if (windowCount >= globalPerSecond) return false;
        windowCount++;
        if (lastByClient.size > 5000) lastByClient.clear();
        lastByClient.set(client, now);
        return true;
    };
}
