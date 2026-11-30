"use client";
import { useEffect, useState } from "react";
import type { Property } from "@/types/property";
import { loginHref, send, useMe } from "@/lib/session";

const reasons = [
    ["data_tidak_sesuai", "Data tidak sesuai"],
    ["sudah_penuh", "Kamar sudah penuh"],
    ["penipuan", "Dugaan penipuan"],
    ["lainnya", "Lainnya"],
] as const;

export default function ManagerContact({ property }: { property: Property }) {
    const [me] = useMe();
    // undefined: daftar simpanan belum dimuat.
    const [saved, setSaved] = useState<boolean>();
    const [status, setStatus] = useState("");
    const [reporting, setReporting] = useState(false);
    const [busy, setBusy] = useState(false);
    const toLogin = () => window.location.assign(loginHref(property.href));
    // Selama status masuk belum diketahui, tombol dinonaktifkan agar pengguna yang sudah masuk tidak dikirim ke halaman login.
    const loading = me === undefined;

    useEffect(() => {
        if (me) send<{ items: { id: number }[] }>("GET", "/me/favorites").then(result => {
            setSaved(result.ok && result.data.items.some(item => item.id === property.id));
        });
    }, [me, property.id]);

    return <>
        <h5 className="mb_24">Hubungi Pengelola</h5>
        <div className="author mb_20"><div className="author-info d-flex flex-column">
            <h6 className="mb_8">{property.title}</h6>
            <p className="mb_12">Tanyakan ketersediaan kamar, biaya masuk, dan waktu kunjungan lewat WhatsApp.</p>
            {/* PRD F-32: terlihat sebelum membuka WhatsApp. */}
            <p className="text-body-default"><strong>Menghubungi pemilik bukan pemesanan.</strong> Kamar belum tertahan sampai Anda sepakat langsung dengan pemilik.</p>
        </div></div>
        <div className="d-grid gap_12">
            <button type="button" className="tf-btn btn-bg-1 w-full" disabled={busy || loading} onClick={async () => {
                if (!me) return toLogin();
                // Jendela dibuka lebih dulu agar tidak diblokir browser, lalu diarahkan setelah API menjawab.
                const tab = window.open("", "_blank");
                setBusy(true);
                const result = await send<{ whatsapp_url: string }>("POST", `/listings/${property.id}/contact`);
                setBusy(false);
                if (result.ok && tab) { tab.opener = null; tab.location.href = result.data.whatsapp_url; setStatus(""); }
                else if (result.ok) window.location.assign(result.data.whatsapp_url);
                else { tab?.close(); setStatus(result.detail); }
            }}><span>{me === null ? "Masuk untuk Hubungi via WhatsApp" : "Hubungi via WhatsApp"}</span><span className="bg-effect" /></button>
            <button type="button" className="tf-btn btn-border w-full" aria-pressed={!!saved} disabled={loading || (!!me && saved === undefined)} onClick={async () => {
                if (!me) return toLogin();
                const result = await send(saved ? "DELETE" : "PUT", `/me/favorites/${property.id}`);
                if (result.ok) setSaved(!saved);
                setStatus(result.ok ? (saved ? "Dihapus dari simpanan." : "Kos disimpan. Lihat di Akun Saya.") : result.detail);
            }}><span>{saved ? "Tersimpan" : "Simpan Kos"}</span></button>
            <button type="button" className="link text-button" style={{ background: "none", border: 0 }} aria-expanded={reporting} disabled={loading} onClick={() => me ? setReporting(!reporting) : toLogin()}>
                Laporkan iklan ini
            </button>
        </div>
        {reporting && <form className="form-account mt_16" onSubmit={async event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const result = await send("POST", `/listings/${property.id}/reports`, { reason: form.get("reason"), note: form.get("note") });
            setStatus(result.ok ? "Terima kasih. Laporan Anda akan diperiksa admin." : result.detail);
            if (result.ok) setReporting(false);
        }}>
            <label htmlFor="report-reason" className="form-label mb_8">Alasan</label>
            <fieldset className="mb_12"><select id="report-reason" name="reason" required defaultValue="">
                <option value="" disabled>Pilih alasan</option>
                {reasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></fieldset>
            <label htmlFor="report-note" className="form-label mb_8">Keterangan (opsional)</label>
            <fieldset className="mb_12"><textarea id="report-note" name="note" maxLength={500} rows={3} /></fieldset>
            <button type="submit" className="tf-btn btn-bg-1 w-full"><span>Kirim Laporan</span></button>
        </form>}
        {status && <p className="mt_16" role="status">{status}</p>}
    </>;
}
