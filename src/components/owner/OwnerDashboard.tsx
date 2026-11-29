"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loginHref, send, useMe } from "@/lib/session";
import { errorStyle, isStaff, statusLabels, type OwnerApplication, type OwnerSummary } from "@/lib/supply";
import { formatDate } from "@/lib/kos";

export default function OwnerDashboard() {
    const [me] = useMe();
    const [application, setApplication] = useState<OwnerApplication | null>(null);
    const [items, setItems] = useState<OwnerSummary[] | null>(null);
    const [error, setError] = useState("");
    const isOwner = !!me && (me.roles.includes("owner") || isStaff(me.roles));

    useEffect(() => {
        if (me === null) window.location.replace(loginHref("/pemilik"));
        if (!me) return;
        if (isOwner) send<{ items: OwnerSummary[] }>("GET", "/owner/properties").then(r => r.ok ? setItems(r.data.items) : setError(r.detail));
        else send<OwnerApplication>("GET", "/owner/application").then(r => r.ok && setApplication(r.data));
    }, [me, isOwner]);

    if (!me) return <div className="tf-container tf-spacing-1"><p role="status">Memuat…</p></div>;

    if (!isOwner) return <div className="tf-container tf-spacing-1"><div className="row justify-content-center"><div className="col-lg-7">
        <h4 className="mb_16">Daftarkan Diri sebagai Pemilik Kos</h4>
        <p className="mb_20">Setelah admin memeriksa pengajuan Anda, Anda bisa memasang dan memperbarui kos sendiri dari ponsel. Iklan tetap diperiksa sebelum tayang.</p>
        {application?.status === "pending" ? <p role="status"><strong>Pengajuan sedang diperiksa.</strong> Dikirim {application.created_at && formatDate(application.created_at)}.</p>
            : application?.status === "approved" ? <p role="status">Pengajuan disetujui. Muat ulang halaman ini.</p>
                : <form className="form-account" onSubmit={async event => {
                    event.preventDefault();
                    const result = await send<OwnerApplication>("POST", "/owner/application", { note: new FormData(event.currentTarget).get("note") });
                    if (result.ok) setApplication(result.data); else setError(result.detail);
                }}>
                    {application?.status === "rejected" && <p className="mb_16" role="alert" style={errorStyle}>Pengajuan sebelumnya ditolak: {application.review_note}</p>}
                    <label htmlFor="apply-note" className="form-label mb_8">Keterangan untuk admin (opsional)</label>
                    <fieldset className="mb_16"><textarea id="apply-note" name="note" rows={3} maxLength={500} placeholder="Contoh: punya 1 kos putri di Rukoh, 8 kamar" /></fieldset>
                    {error && <p className="mb_16" role="alert" style={errorStyle}>{error}</p>}
                    <button type="submit" className="tf-btn btn-bg-1"><span>Ajukan sebagai Pemilik</span></button>
                </form>}
    </div></div></div>;

    return <div className="tf-container tf-spacing-1">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap_12 mb_24">
            <h4>Kos Saya</h4>
            <Link href="/pemilik/kos/baru" className="tf-btn btn-bg-1 btn-px-28"><span>Tambah Kos</span></Link>
        </div>
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        {items === null ? <p role="status">Memuat…</p> : items.length === 0 ? <p>Belum ada kos. Mulai dengan <Link href="/pemilik/kos/baru" className="link">menambah kos</Link>.</p> :
            <ul className="d-grid gap_16">{items.map(item => <li key={item.id} className="d-grid gap_8" style={{ border: "1px solid #e4e4e4", borderRadius: 12, padding: 16 }}>
                <div className="d-flex justify-content-between flex-wrap gap_8">
                    <Link href={`/pemilik/kos/${item.id}`} className="link h6">{item.name}</Link>
                    <span className="tag text-button-small fw-6">{statusLabels[item.status]}</span>
                </div>
                <p>{item.area_name} · {item.room_types} tipe kamar · {item.available_rooms} kamar tersedia · {item.photos} foto · {item.leads_30d} kontak dalam 30 hari</p>
                {item.review_note && (item.status === "needs_revision" || item.status === "suspended") && <p role="alert" style={errorStyle}>Catatan admin: {item.review_note}</p>}
                {(item.pending_revision || item.pending_photos > 0) && <p>Perubahan menunggu pemeriksaan admin; versi lama tetap tayang.</p>}
                {item.needs_confirmation && item.status === "published" && <p role="status"><strong>Konfirmasi stok kamar.</strong> Sudah 10 hari atau lebih sejak terakhir dikonfirmasi. <Link href={`/pemilik/kos/${item.id}#kamar`} className="link">Perbarui sekarang</Link></p>}
            </li>)}</ul>}
    </div>;
}
