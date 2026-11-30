"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { components } from "@/types/api";
import { loginHref, send, useMe } from "@/lib/session";
import { errorStyle, isStaff, reportReasonLabels, type AdminOwnerApplication, type AdminReport, type AuditEntry, type ReviewItem } from "@/lib/supply";
import { formatDate } from "@/lib/kos";
import { ago, useLive } from "@/lib/live";
import { Empty, Head, Live, Shell, Stat, StatusBadge, Thumb, type NavItem } from "@/components/dashboard/Dashboard";

type Summary = components["schemas"]["AdminSummary"];
const tabIds = ["ringkasan", "periksa", "pemilik", "laporan", "induk", "riwayat"] as const;
type Tab = (typeof tabIds)[number];

/** Hanya untuk admin dan superadmin; setiap permintaan tetap diperiksa API. */
export default function AdminPanel() {
    const [me] = useMe();
    useEffect(() => { if (me === null) window.location.replace(loginHref("/admin")); }, [me]);
    if (!me) return <Shell title="Admin"><p role="status">Memuat…</p></Shell>;
    if (!isStaff(me.roles)) return <Shell title="Admin"><p role="alert">Halaman ini khusus admin.</p></Shell>;
    return <Panel />;
}

function Panel() {
    const [tab, setTabState] = useState<Tab>("ringkasan");
    const [summary, setSummary] = useState<Summary | null>(null);
    const [toast, setToast] = useState("");
    const previous = useRef<number | null>(null);

    // Tab disimpan di alamat (?tab=) agar bisa dibagikan dan tombol kembali bekerja.
    useEffect(() => {
        const fromUrl = () => {
            const t = new URLSearchParams(window.location.search).get("tab") as Tab | null;
            setTabState(t && tabIds.includes(t) ? t : "ringkasan");
        };
        fromUrl();
        window.addEventListener("popstate", fromUrl);
        return () => window.removeEventListener("popstate", fromUrl);
    }, []);
    const setTab = (t: string) => {
        setTabState(t as Tab);
        window.history.pushState(null, "", t === "ringkasan" ? "/admin" : `/admin?tab=${t}`);
    };

    const live = useLive(useCallback(async () => {
        const r = await send<Summary>("GET", "/admin/summary");
        if (!r.ok) return;
        const waiting = r.data.reviews_pending + r.data.owners_pending + r.data.reports_open;
        if (previous.current !== null && r.data.reviews_pending > previous.current)
            setToast(`${r.data.reviews_pending - previous.current} kos baru menunggu pemeriksaan`);
        previous.current = r.data.reviews_pending;
        document.title = `${waiting ? `(${waiting}) ` : ""}Panel Admin | Kuala Kos`;
        setSummary(r.data);
    }, []), 15000);

    const nav: NavItem[] = [
        { id: "ringkasan", label: "Ringkasan" },
        { id: "periksa", label: "Pemeriksaan Kos", count: summary?.reviews_pending },
        { id: "pemilik", label: "Pengajuan Pemilik", count: summary?.owners_pending },
        { id: "laporan", label: "Laporan", count: summary?.reports_open },
        { id: "induk", label: "Data Induk" },
        { id: "riwayat", label: "Riwayat" },
        { id: "kos-baru", label: "+ Tambah Kos", href: "/pemilik/kos/baru" },
    ];
    const titles: Record<Tab, string> = {
        ringkasan: "Ringkasan", periksa: "Pemeriksaan Kos", pemilik: "Pengajuan Pemilik", laporan: "Laporan", induk: "Data Induk", riwayat: "Riwayat",
    };

    return <Shell title="Admin" nav={nav} active={tab} onSelect={setTab}>
        <Head title={titles[tab]} subtitle={tab === "ringkasan" ? "Semua yang perlu ditangani hari ini." : undefined}>
            <Live {...live} onRefresh={live.refresh} />
        </Head>
        <div role="tabpanel" aria-label={titles[tab]} className="d-grid gap_20">
            {tab === "ringkasan" && <Overview summary={summary} onOpen={setTab} tick={live.updatedAt} />}
            {tab === "periksa" && <Reviews tick={live.updatedAt} />}
            {tab === "pemilik" && <Owners tick={live.updatedAt} onChange={live.refresh} />}
            {tab === "laporan" && <Reports tick={live.updatedAt} onChange={live.refresh} />}
            {tab === "induk" && <MasterData />}
            {tab === "riwayat" && <Audit />}
        </div>
        {toast && <div className="kk-toast" role="status">{toast}
            <button type="button" onClick={() => { setTab("periksa"); setToast(""); }}>Lihat</button>
            <button type="button" aria-label="Tutup" onClick={() => setToast("")}>×</button></div>}
    </Shell>;
}

/** Memuat daftar dan memuat ulang setiap kali ringkasan diperbarui (tick). */
function useList<T>(path: string, tick: Date | null = null) {
    const [items, setItems] = useState<T[] | null>(null);
    const [error, setError] = useState("");
    const load = useCallback(() => send<{ items: T[] }>("GET", path).then(r => r.ok ? setItems(r.data.items) : setError(r.detail)), [path]);
    useEffect(() => { load(); }, [load, tick]);
    return { items, error, load };
}

function Overview({ summary, onOpen, tick }: { summary: Summary | null; onOpen: (t: string) => void; tick: Date | null }) {
    const { items } = useList<ReviewItem>("/admin/reviews", tick);
    if (!summary) return <p role="status">Memuat…</p>;
    return <>
        <div className="kk-stats">
            <Stat label="Menunggu pemeriksaan" value={summary.reviews_pending} tone={summary.reviews_pending ? "warn" : undefined}
                hint={summary.oldest_review_since ? `terlama ${ago(summary.oldest_review_since)}` : "antrean kosong"} onClick={() => onOpen("periksa")} />
            <Stat label="Pengajuan pemilik" value={summary.owners_pending} tone={summary.owners_pending ? "warn" : undefined} hint="menunggu keputusan" onClick={() => onOpen("pemilik")} />
            <Stat label="Laporan terbuka" value={summary.reports_open} tone={summary.reports_open ? "alert" : undefined} hint="dari pencari" onClick={() => onOpen("laporan")} />
            <Stat label="Kos tayang" value={summary.published} hint={`${summary.suspended} ditangguhkan · ${summary.drafts} draf`} />
            <Stat label="Pemilik" value={summary.owners} hint={`${summary.users} akun aktif`} />
            <Stat label="Kontak 7 hari" value={summary.leads_7d} hint="pencari menghubungi pemilik" />
        </div>
        <section className="kk-card" aria-labelledby="antrean-title">
            <div className="kk-card-head"><h2 id="antrean-title">Antrean terlama</h2>
                {summary.reviews_pending > 0 && <button type="button" className="kk-btn ghost" onClick={() => onOpen("periksa")}>Lihat semua</button>}</div>
            {items === null ? <p role="status">Memuat…</p> : items.length === 0 ? <Empty title="Antrean kosong">Tidak ada kos yang menunggu pemeriksaan.</Empty>
                : <ul className="kk-list">{items.slice(0, 5).map(item => <ReviewRow key={item.id} item={item} />)}</ul>}
        </section>
    </>;
}

function ReviewRow({ item }: { item: ReviewItem }) {
    const tags = [item.status === "submitted" && "Pengajuan baru", item.pending_revision && "Perubahan data", item.pending_photos > 0 && `${item.pending_photos} foto baru`].filter(Boolean) as string[];
    return <li className="kk-item">
        <Thumb src={item.photo} />
        <div className="kk-item-body">
            <div className="kk-item-title"><Link href={`/pemilik/kos/${item.id}`}>{item.name}</Link><StatusBadge status={item.status} /></div>
            <div className="kk-meta"><span>{item.area_name}</span><span>Pemilik: <b>{item.owner_name}</b></span><span>Menunggu {ago(item.waiting_since)}</span></div>
            <div className="d-flex flex-wrap gap_8">{tags.map(t => <span key={t} className="kk-badge info">{t}</span>)}</div>
        </div>
        <div className="kk-actions"><a href={`/pemilik/kos/${item.id}`} className="kk-btn" aria-label={`Periksa ${item.name}`}>Periksa</a></div>
    </li>;
}

function Reviews({ tick }: { tick: Date | null }) {
    const { items, error } = useList<ReviewItem>("/admin/reviews", tick);
    return <section className="kk-card" aria-label="Antrean pemeriksaan">
        <p className="mb_16 kk-small">Kos baru, perubahan data, dan foto baru, terlama di atas. Buka kos untuk memeriksa, lalu setujui atau minta perbaikan.</p>
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        {items === null ? <p role="status">Memuat…</p> : items.length === 0 ? <Empty title="Antrean kosong">Tidak ada yang menunggu pemeriksaan.</Empty>
            : <ul className="kk-list">{items.map(item => <ReviewRow key={item.id} item={item} />)}</ul>}
    </section>;
}

function Owners({ tick, onChange }: { tick: Date | null; onChange: () => void }) {
    const { items, error, load } = useList<AdminOwnerApplication>("/admin/owner-applications", tick);
    const [message, setMessage] = useState("");
    const decide = async (id: number, action: "approve" | "reject", note: string) => {
        const result = await send("POST", `/admin/owner-applications/${id}/${action}`, { note });
        setMessage(result.ok ? (action === "approve" ? "Pemilik disetujui." : "Pengajuan ditolak.") : result.detail);
        if (result.ok) { load(); onChange(); }
    };
    return <section className="kk-card" aria-label="Pengajuan pemilik">
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        {message && <p role="status" className="mb_12">{message}</p>}
        {items === null ? <p role="status">Memuat…</p> : items.length === 0 ? <Empty title="Tidak ada pengajuan">Semua pengajuan pemilik sudah diputuskan.</Empty>
            : <ul className="kk-list">{items.map(item => <li key={item.user_id} className="kk-item no-thumb">
                <div className="kk-item-body">
                    <div className="kk-item-title"><strong>{item.name}</strong><span className="kk-badge info">Menunggu</span></div>
                    <div className="kk-meta"><span>{item.phone}</span><span>Diajukan {ago(item.created_at)}</span></div>
                    {item.note && <p className="kk-note info">“{item.note}”</p>}
                    <form className="d-flex flex-wrap gap_8" onSubmit={e => { e.preventDefault(); decide(item.user_id, "reject", String(new FormData(e.currentTarget).get("note"))); }}>
                        <input name="note" className="kk-search" aria-label={`Alasan menolak ${item.name}`} placeholder="Alasan bila menolak" style={{ flex: "1 1 200px" }} />
                        <button type="submit" className="kk-btn danger">Tolak</button>
                    </form>
                </div>
                <div className="kk-actions"><button type="button" className="kk-btn primary" onClick={() => decide(item.user_id, "approve", "")}>Setujui</button></div>
            </li>)}</ul>}
    </section>;
}

function Reports({ tick, onChange }: { tick: Date | null; onChange: () => void }) {
    const { items, error, load } = useList<AdminReport>("/admin/reports", tick);
    const [message, setMessage] = useState("");
    return <section className="kk-card" aria-label="Laporan">
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        {message && <p role="status" className="mb_12">{message}</p>}
        {items === null ? <p role="status">Memuat…</p> : items.length === 0 ? <Empty title="Tidak ada laporan terbuka" />
            : <ul className="kk-list">{items.map(item => <li key={item.id} className="kk-item no-thumb">
                <div className="kk-item-body">
                    <div className="kk-item-title"><Link href={`/pemilik/kos/${item.property_id}`}>{item.property_name}</Link><StatusBadge status={item.property_status} />
                        <span className={`kk-badge ${item.reason === "penipuan" ? "danger" : "warn"}`}>{reportReasonLabels[item.reason] ?? item.reason}</span></div>
                    <div className="kk-meta"><span>Oleh <b>{item.reporter_name}</b></span><span>{ago(item.created_at)}</span></div>
                    {item.note && <p className="kk-note">“{item.note}”</p>}
                    <form className="d-flex flex-wrap gap_8" onSubmit={async e => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        const result = await send("POST", `/admin/reports/${item.id}/resolve`, { status: (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value"), note: f.get("note") });
                        setMessage(result.ok ? "Laporan ditutup." : result.detail);
                        if (result.ok) { load(); onChange(); }
                    }}>
                        <input name="note" className="kk-search" aria-label="Catatan tindak lanjut" placeholder="Catatan tindak lanjut (wajib)" style={{ flex: "1 1 240px" }} />
                        <button type="submit" value="resolved" className="kk-btn">Ditindaklanjuti</button>
                        <button type="submit" value="dismissed" className="kk-btn ghost">Tidak Terbukti</button>
                    </form>
                </div>
            </li>)}</ul>}
    </section>;
}

function MasterData() {
    const [message, setMessage] = useState("");
    const [failed, setFailed] = useState(false);
    const [areas, setAreas] = useState<{ slug: string; name: string; regency: string; aliases?: string[] }[]>([]);
    const [amenities, setAmenities] = useState<{ scope: string; name: string }[]>([]);
    const [landmarks, setLandmarks] = useState<{ id: number; name: string; category: string }[]>([]);
    const loadAll = () => {
        fetch("/api/v1/areas").then(r => r.json()).then(d => setAreas(d.items)).catch(() => undefined);
        fetch("/api/v1/amenities").then(r => r.json()).then(d => setAmenities(d.items)).catch(() => undefined);
        send<{ items: { id: number; name: string; category: string }[] }>("GET", "/admin/landmarks").then(r => r.ok && setLandmarks(r.data.items));
    };
    useEffect(() => { loadAll(); }, []);
    const remove = async (body: Record<string, unknown>, label: string) => {
        if (!window.confirm(`Hapus ${label}?`)) return;
        const result = await send("POST", "/admin/master-data/remove", body);
        setFailed(!result.ok);
        setMessage(result.ok ? `${label} dihapus.` : result.detail);
        if (result.ok) loadAll();
    };
    const del = (body: Record<string, unknown>, label: string) =>
        <button type="button" className="kk-badge danger" style={{ border: 0, cursor: "pointer" }} aria-label={`Hapus ${label}`} onClick={() => remove(body, label)}>hapus</button>;
    const submit = (kind: string) => async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
        const body: Record<string, unknown> = { kind, ...f };
        if (f.lat) Object.assign(body, { lat: Number(f.lat), lng: Number(f.lng) });
        const result = await send("POST", "/admin/master-data", body);
        setFailed(!result.ok);
        setMessage(result.ok ? "Tersimpan dan langsung berlaku." : result.detail);
        if (result.ok) { form.reset(); loadAll(); }
    };
    const form = "kk-card form-account d-flex flex-wrap gap_12 align-items-end";
    return <section aria-label="Data induk" className="d-grid gap_16">
        {message && <p role={failed ? "alert" : "status"} style={failed ? errorStyle : undefined}>{message}</p>}
        <div className="kk-grid-2">
            <form className={form} onSubmit={submit("area")}>
                <strong style={{ flexBasis: "100%" }}>Kawasan baru</strong>
                <input name="name" aria-label="Nama kawasan" placeholder="Nama kawasan, mis. Lamreung" required />
                <select name="regency" aria-label="Kabupaten/kota" required defaultValue=""><option value="" disabled>Kabupaten/kota</option><option>Banda Aceh</option><option>Aceh Besar</option></select>
                <button type="submit" className="kk-btn">Tambah</button>
            </form>
            <form className={form} onSubmit={submit("alias")}>
                <strong style={{ flexBasis: "100%" }}>Alias kawasan (ejaan lain untuk pencarian)</strong>
                <select name="slug" aria-label="Kawasan" required defaultValue=""><option value="" disabled>Kawasan</option>{areas.map(a => <option key={a.slug} value={a.slug}>{a.name}</option>)}</select>
                <input name="alias" aria-label="Alias" placeholder="mis. Peurada Utama" required />
                <button type="submit" className="kk-btn">Tambah</button>
            </form>
            <form className={form} onSubmit={submit("landmark")}>
                <strong style={{ flexBasis: "100%" }}>Tempat penting (untuk “Tempat Terdekat”)</strong>
                <input name="name" aria-label="Nama tempat" placeholder="Nama tempat" required />
                <select name="category" aria-label="Kategori" defaultValue="campus"><option value="campus">Kampus</option><option value="hospital">Rumah sakit</option><option value="other">Lainnya</option></select>
                <input name="lat" aria-label="Lintang" type="number" step="any" placeholder="Lintang, mis. 5.5692" required />
                <input name="lng" aria-label="Bujur" type="number" step="any" placeholder="Bujur, mis. 95.3712" required />
                <button type="submit" className="kk-btn">Tambah</button>
            </form>
            <form className={form} onSubmit={submit("amenity")}>
                <strong style={{ flexBasis: "100%" }}>Fasilitas atau aturan baru</strong>
                <select name="scope" aria-label="Lingkup" defaultValue="room"><option value="room">Fasilitas kamar</option><option value="shared">Fasilitas bersama</option><option value="rule">Aturan</option></select>
                <input name="name" aria-label="Nama fasilitas" placeholder="Nama" required />
                <button type="submit" className="kk-btn">Tambah</button>
            </form>
        </div>
        <div className="kk-card">
            <h2 style={{ fontSize: 18 }} className="mb_8">Data saat ini</h2>
            <p className="kk-small mb_16">Kawasan dan fasilitas yang masih dipakai kos tidak bisa dihapus.</p>
            <p className="mb_8"><strong>Kawasan ({areas.length})</strong></p>
            <ul className="d-grid gap_8 mb_16">{areas.map(a => <li key={a.slug}>
                <strong>{a.name}</strong> <span className="kk-small">{a.regency}</span> {del({ kind: "area", slug: a.slug }, `kawasan ${a.name}`)}
                {a.aliases?.length ? <span className="kk-small"> · alias: {a.aliases.map(alias => <span key={alias}>{alias} {del({ kind: "alias", slug: a.slug, alias }, `alias ${alias}`)} </span>)}</span> : null}
            </li>)}</ul>
            <p className="mb_8"><strong>Tempat penting ({landmarks.length})</strong></p>
            <ul className="d-grid gap_8 mb_16">{landmarks.map(l => <li key={l.id}>{l.name} {del({ kind: "landmark", id: l.id }, l.name)}</li>)}</ul>
            <p className="mb_8"><strong>Fasilitas dan aturan ({amenities.length})</strong></p>
            <p className="d-flex flex-wrap gap_12">{amenities.map(a => <span key={a.scope + a.name}>{a.name} <span className="kk-small">({a.scope})</span> {del({ kind: "amenity", scope: a.scope, name: a.name }, a.name)}</span>)}</p>
        </div>
    </section>;
}

const actionLabels: Record<string, string> = {
    "owner.approved": "Menyetujui pemilik", "owner.rejected": "Menolak pemilik",
    "property.approve": "Menayangkan kos", "property.request_revision": "Meminta perbaikan", "property.suspend": "Menangguhkan kos",
    "property.unsuspend": "Menayangkan kembali", "property.archive": "Mengarsipkan kos",
    "property.create_on_behalf": "Membuat kos atas nama pemilik", "property.update_on_behalf": "Mengubah kos atas nama pemilik",
    "property.submit_on_behalf": "Mengirim kos atas nama pemilik", "photo.add_on_behalf": "Menambah foto atas nama pemilik",
    "photo.delete_on_behalf": "Menghapus foto atas nama pemilik", "room.availability": "Memperbarui stok", "room.save": "Menyimpan tipe kamar",
    "room.delete": "Menghapus tipe kamar", "report.resolved": "Menindaklanjuti laporan", "report.dismissed": "Menutup laporan (tidak terbukti)",
    "admin.grant": "Menjadikan admin", "admin.revoke": "Mencabut admin", "superadmin.create": "Superadmin dibuat", "account.delete": "Menghapus akun",
};
const actionLabel = (a: string) => actionLabels[a] ?? (a.startsWith("master.add_") ? "Menambah data induk" : a.startsWith("master.remove_") ? "Menghapus data induk" : a);

function Audit() {
    const [items, setItems] = useState<AuditEntry[]>([]);
    const [done, setDone] = useState(false);
    const more = useCallback(async (before = 0) => {
        const result = await send<{ items: AuditEntry[] }>("GET", `/admin/audit-logs${before ? `?before=${before}` : ""}`);
        if (!result.ok) return;
        setItems(current => before ? [...current, ...result.data.items] : result.data.items);
        setDone(result.data.items.length < 50);
    }, []);
    useEffect(() => { more(); }, [more]);
    return <section className="kk-card" aria-label="Riwayat">
        <p className="kk-small mb_12">Catatan ini tidak bisa diubah atau dihapus dari aplikasi.</p>
        <ul className="d-grid">{items.map(e => <li key={e.id} style={{ borderBottom: "1px solid var(--Line)", padding: "10px 0" }} className="d-flex flex-wrap justify-content-between gap_8">
            <span><strong>{actionLabel(e.action)}</strong> <code className="kk-small">{e.action}</code> · {e.actor_name ?? "Server"} · {e.target_type}{e.target_id ? ` #${e.target_id}` : ""}
                {Object.keys(e.detail ?? {}).length > 0 && <code className="d-block kk-small" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(e.detail)}</code>}</span>
            <span className="kk-small" title={formatDate(e.created_at)}>{new Date(e.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</span>
        </li>)}</ul>
        {!done && items.length > 0 && <button type="button" className="kk-btn ghost mt_12" onClick={() => more(items[items.length - 1].id)}>Muat lebih banyak</button>}
    </section>;
}
