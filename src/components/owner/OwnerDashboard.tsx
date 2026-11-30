"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loginHref, send, useMe } from "@/lib/session";
import { errorStyle, isStaff, type OwnerApplication, type OwnerSummary, type PropertyStatus } from "@/lib/supply";
import { formatDate, formatRupiah } from "@/lib/kos";
import { listingHref } from "@/lib/api";
import { ago, useLive } from "@/lib/live";
import { Empty, Head, Live, Shell, Stat, StatusBadge, Thumb } from "@/components/dashboard/Dashboard";

const filters: [PropertyStatus | "semua", string][] = [
    ["semua", "Semua"], ["published", "Tayang"], ["submitted", "Diperiksa"], ["needs_revision", "Perlu Perbaikan"], ["draft", "Draf"], ["suspended", "Ditangguhkan"],
];

export default function OwnerDashboard() {
    const [me] = useMe();
    useEffect(() => { if (me === null) window.location.replace(loginHref("/pemilik")); }, [me]);
    if (!me) return <Shell title="Pemilik"><p role="status">Memuat…</p></Shell>;
    if (!me.roles.includes("owner") && !isStaff(me.roles)) return <Apply />;
    return <Listings />;
}

function Apply() {
    const [application, setApplication] = useState<OwnerApplication | null | undefined>(undefined);
    const [error, setError] = useState("");
    // Status pengajuan diperiksa berkala; begitu disetujui, halaman dimuat ulang menjadi dasbor pemilik.
    useLive(useCallback(async () => {
        const r = await send<OwnerApplication>("GET", "/owner/application");
        setApplication(r.ok ? r.data : null);
        if (r.ok && r.data.status === "approved") window.location.reload();
    }, []), 20000);
    const status = application?.status;
    return <Shell title="Pemilik">
        <Head title="Pasang Kos di Kuala Kos" subtitle="Gratis. Kelola iklan, harga, dan stok kamar sendiri dari ponsel." />
        <ol className="kk-steps">
            <li className={status ? "done" : ""}><strong className="d-block">Ajukan diri</strong>Ceritakan singkat kos yang Anda kelola.</li>
            <li className={status === "approved" ? "done" : ""}><strong className="d-block">Diperiksa admin</strong>Biasanya kurang dari 1 hari kerja.</li>
            <li><strong className="d-block">Pasang kos</strong>Isi data, tipe kamar, harga, dan minimal 4 foto. Iklan diperiksa sebelum tayang.</li>
        </ol>
        <section className="kk-card" aria-label="Pengajuan pemilik">
            {application === undefined ? <p role="status">Memuat…</p>
                : status === "pending" ? <p role="status"><strong>Pengajuan sedang diperiksa.</strong> Dikirim {application?.created_at && formatDate(application.created_at)}. Halaman ini berubah sendiri begitu disetujui.</p>
                    : status === "approved" ? <p role="status">Pengajuan disetujui. <a className="link" href="/pemilik">Muat ulang halaman ini</a> untuk mulai memasang kos.</p>
                        : <form className="form-account d-grid gap_12" onSubmit={async event => {
                            event.preventDefault();
                            const result = await send<OwnerApplication>("POST", "/owner/application", { note: new FormData(event.currentTarget).get("note") });
                            if (result.ok) setApplication(result.data); else setError(result.detail);
                        }}>
                            {status === "rejected" && <p className="kk-note" role="alert">Pengajuan sebelumnya ditolak: {application?.review_note}</p>}
                            <label htmlFor="apply-note" className="form-label">Keterangan untuk admin (opsional)</label>
                            <textarea id="apply-note" name="note" rows={3} maxLength={500} placeholder="Contoh: punya 1 kos putri di Rukoh, 8 kamar" />
                            {error && <p role="alert" style={errorStyle}>{error}</p>}
                            <div><button type="submit" className="kk-btn primary">Ajukan sebagai Pemilik</button></div>
                        </form>}
        </section>
    </Shell>;
}

function Listings() {
    const [items, setItems] = useState<OwnerSummary[] | null>(null);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState<(typeof filters)[number][0]>("semua");
    const [query, setQuery] = useState("");
    const load = useCallback(async () => {
        const r = await send<{ items: OwnerSummary[] }>("GET", "/owner/properties");
        if (r.ok) { setItems(r.data.items); setError(""); } else setError(r.detail);
    }, []);
    const live = useLive(load, 20000);

    const all = useMemo(() => items ?? [], [items]);
    const counts = useMemo(() => Object.fromEntries(filters.map(([id]) => [id, id === "semua" ? all.length : all.filter(i => i.status === id).length])), [all]);
    const shown = all.filter(i => (filter === "semua" || i.status === filter) && i.name.toLowerCase().includes(query.trim().toLowerCase()));
    const todo = all.filter(i => i.status === "needs_revision" || i.status === "suspended" || i.status === "draft" || (i.status === "published" && i.needs_confirmation));
    const published = all.filter(i => i.status === "published");

    return <Shell title="Pemilik">
        <Head title="Kos Saya" subtitle="Kelola iklan, harga, dan stok kamar. Data diperbarui otomatis.">
            <Live {...live} onRefresh={live.refresh} />
            <Link href="/pemilik/kos/baru" className="kk-btn primary">+ Tambah Kos</Link>
        </Head>
        {error && <p role="alert" style={errorStyle}>{error}</p>}

        <div className="kk-stats">
            <Stat label="Kos tayang" value={published.length} hint={`dari ${all.length} kos`} />
            <Stat label="Kamar tersedia" value={published.reduce((n, i) => n + i.available_rooms, 0)} hint="di kos yang tayang" />
            <Stat label="Kontak 30 hari" value={all.reduce((n, i) => n + i.leads_30d, 0)} hint="pencari menekan Hubungi" />
            <Stat label="Perlu tindakan" value={todo.length} tone={todo.length ? "warn" : undefined} hint={todo.length ? "lihat daftar di bawah" : "semua beres"} />
        </div>

        {todo.length > 0 && <section className="kk-card" aria-labelledby="todo-title">
            <h2 id="todo-title">Perlu tindakan</h2>
            <ul className="d-grid gap_8">{todo.map(i => <li key={i.id} className="d-flex flex-wrap justify-content-between align-items-center gap_8">
                <span><StatusBadge status={i.status} /> <strong>{i.name}</strong>{" "}
                    <span className="kk-small">{i.status === "needs_revision" ? `Admin: ${i.review_note}` : i.status === "suspended" ? `Ditangguhkan: ${i.review_note}` : i.status === "draft" ? "Draf belum dikirim untuk diperiksa" : "Stok belum dikonfirmasi 10 hari atau lebih"}</span></span>
                <Link href={`/pemilik/kos/${i.id}${i.status === "published" ? "#kamar" : ""}`} className="kk-btn ghost">{i.status === "published" ? "Perbarui stok" : i.status === "draft" ? "Lanjutkan" : "Perbaiki"}</Link>
            </li>)}</ul>
        </section>}

        <section className="kk-card" aria-labelledby="kos-title">
            <div className="kk-card-head">
                <h2 id="kos-title">Daftar Kos</h2>
                <input className="kk-search" type="search" placeholder="Cari nama kos" aria-label="Cari nama kos" value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            <div className="kk-tabs mb_16" role="group" aria-label="Saring status">{filters.map(([id, label]) =>
                <button key={id} type="button" className="kk-tab" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}<span>{counts[id]}</span></button>)}</div>
            {items === null ? <p role="status">Memuat…</p>
                : all.length === 0 ? <Empty title="Belum ada kos">Mulai dengan <Link href="/pemilik/kos/baru" className="link">menambah kos</Link>. Siapkan alamat, harga per tipe kamar, dan minimal 4 foto.</Empty>
                    : shown.length === 0 ? <Empty title="Tidak ada kos di filter ini" />
                        : <ul className="kk-list">{shown.map(i => <PropertyRow key={i.id} item={i} onChange={live.refresh} />)}</ul>}
        </section>
    </Shell>;
}

function PropertyRow({ item, onChange }: { item: OwnerSummary; onChange: () => void }) {
    return <li className="kk-item">
        <Thumb src={item.photo} />
        <div className="kk-item-body">
            <div className="kk-item-title"><Link href={`/pemilik/kos/${item.id}`}>{item.name}</Link><StatusBadge status={item.status} /></div>
            <div className="kk-meta">
                <span>{item.area_name}</span>
                {item.price_monthly != null && <span className="kk-price">Mulai {formatRupiah(item.price_monthly)}/bulan</span>}
                <span><b>{item.room_types}</b> tipe kamar</span>
                <span><b>{item.photos}</b> foto</span>
                <span><b>{item.leads_30d}</b> kontak 30 hari</span>
            </div>
            {(item.pending_revision || item.pending_photos > 0) && <p className="kk-note info">Perubahan menunggu pemeriksaan admin; versi lama tetap tayang.</p>}
            {item.rooms.length > 0 && <Stock item={item} onChange={onChange} />}
        </div>
        <div className="kk-actions">
            <Link href={`/pemilik/kos/${item.id}`} className="kk-btn">Kelola</Link>
            {item.status === "published" && <Link href={listingHref(item.id, item.slug)} className="kk-btn ghost" target="_blank">Lihat iklan</Link>}
        </div>
    </li>;
}

/** Ubah stok langsung dari daftar, seperti stok produk di toko daring. */
function Stock({ item, onChange }: { item: OwnerSummary; onChange: () => void }) {
    const [draft, setDraft] = useState<Record<number, number>>({});
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const value = (room: OwnerSummary["rooms"][number]) => draft[room.id] ?? room.available_rooms ?? 0;
    const save = async (rooms: OwnerSummary["rooms"]) => {
        setSaving(true);
        const results = await Promise.all(rooms.map(room => send("PATCH", `/owner/rooms/${room.id}/availability`, { available_rooms: value(room) })));
        const failed = results.find(r => !r.ok);
        setMessage(failed && !failed.ok ? failed.detail : "Stok tersimpan.");
        if (!failed) setDraft({});
        setSaving(false);
        onChange();
    };
    const changed = item.rooms.filter(room => draft[room.id] !== undefined && draft[room.id] !== room.available_rooms);
    const stale = item.status === "published" && item.needs_confirmation;
    return <div className="kk-stock" aria-label={`Stok ${item.name}`}>
        {item.rooms.map(room => <div key={room.id} className="kk-stock-row">
            <span>{room.name}</span>
            <span className="kk-stepper">
                <button type="button" aria-label={`Kurangi stok ${room.name}`} disabled={saving || value(room) <= 0} onClick={() => setDraft({ ...draft, [room.id]: value(room) - 1 })}>−</button>
                <input type="number" min={0} max={500} inputMode="numeric" aria-label={`Kamar tersedia ${room.name}`} value={value(room)}
                    onChange={e => setDraft({ ...draft, [room.id]: Math.max(0, Math.min(500, Number(e.target.value) || 0)) })} />
                <button type="button" aria-label={`Tambah stok ${room.name}`} disabled={saving || value(room) >= 500} onClick={() => setDraft({ ...draft, [room.id]: value(room) + 1 })}>+</button>
            </span>
            <span className="kk-small">{room.available_rooms === null ? "Belum diisi" : room.availability_confirmed_at ? `Dikonfirmasi ${ago(room.availability_confirmed_at)}` : "Belum dikonfirmasi"}</span>
        </div>)}
        <div className="d-flex flex-wrap align-items-center gap_8">
            {changed.length > 0 && <button type="button" className="kk-btn" disabled={saving} onClick={() => save(changed)}>{saving ? "Menyimpan…" : "Simpan stok"}</button>}
            {changed.length === 0 && stale && <button type="button" className="kk-btn primary" disabled={saving} onClick={() => save(item.rooms)}>{saving ? "Menyimpan…" : "Stok masih sama"}</button>}
            {message && <span role="status" className="kk-small">{message}</span>}
        </div>
    </div>;
}

