"use client";
import { useState } from "react";
import { send } from "@/lib/session";
import { errorStyle, type OwnerDetail } from "@/lib/supply";

/** Tindakan pemeriksaan untuk admin di halaman kos. API tetap memeriksa peran pada setiap permintaan. */
export default function AdminActions({ detail, onDone }: { detail: OwnerDetail; onDone: () => void }) {
    const [note, setNote] = useState("");
    const [message, setMessage] = useState("");
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState(false);
    const act = async (action: string, body?: object) => {
        setBusy(true);
        const result = await send("POST", `/admin/properties/${detail.id}/${action}`, body);
        setBusy(false);
        setFailed(!result.ok);
        setMessage(result.ok ? "Tersimpan." : result.detail);
        if (result.ok) { setNote(""); onDone(); }
    };
    const pending = detail.status === "submitted" || !!detail.pending_revision || detail.photos.some(p => p.status === "pending");
    return <section className="kk-card" style={{ borderColor: "var(--Text-primary)", borderWidth: 2 }} aria-labelledby="admin-title">
        <h5 id="admin-title" className="mb_8">Pemeriksaan Admin</h5>
        <p className="mb_12">Pemilik: {detail.owner_name} · {detail.owner_phone}</p>
        <label htmlFor="admin-note" className="form-label mb_8">Alasan (wajib untuk perbaikan, penangguhan, dan arsip)</label>
        <textarea id="admin-note" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} className="mb_12" style={{ width: "100%" }} />
        <fieldset className="d-flex flex-wrap gap_12" disabled={busy}>
            {pending && <button type="button" className="kk-btn primary" onClick={() => act("approve")}>Setujui</button>}
            {pending && <button type="button" className="kk-btn ghost" onClick={() => act("request-revision", { note })}>Minta Perbaikan</button>}
            {detail.status === "published" && <button type="button" className="kk-btn ghost" onClick={() => act("suspend", { note })}>Tangguhkan</button>}
            {detail.status === "suspended" && <button type="button" className="kk-btn ghost" onClick={() => act("unsuspend", { note })}>Tayangkan Kembali</button>}
            {detail.status !== "archived" && <button type="button" className="kk-btn ghost" onClick={() => act("archive", { note })}>Arsipkan</button>}
        </fieldset>
        {message && <p className="mt_12" role={failed ? "alert" : "status"} style={failed ? errorStyle : undefined}>{message}{!failed && <> <a href="/admin?tab=periksa" className="link">Kembali ke antrean</a></>}</p>}
    </section>;
}
