"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { loginHref, send, useMe } from "@/lib/session";
import { errorStyle, isStaff, reportReasonLabels, statusLabels, type AdminOwnerApplication, type AdminReport, type AuditEntry, type ReviewItem } from "@/lib/supply";
import { formatDate } from "@/lib/kos";

const tabs = [["periksa", "Pemeriksaan Kos"], ["pemilik", "Pengajuan Pemilik"], ["laporan", "Laporan"], ["induk", "Data Induk"], ["riwayat", "Riwayat"]] as const;
type Tab = (typeof tabs)[number][0];
const row = { borderBottom: "1px solid #eee", padding: "12px 0" } as const;

/** Hanya untuk admin dan superadmin; setiap permintaan tetap diperiksa API. */
export default function AdminPanel() {
    const [me] = useMe();
    const [tab, setTab] = useState<Tab>("periksa");
    useEffect(() => { if (me === null) window.location.replace(loginHref("/admin")); }, [me]);
    if (!me) return <div className="tf-container tf-spacing-1"><p role="status">Memuat…</p></div>;
    if (!isStaff(me.roles)) return <div className="tf-container tf-spacing-1"><p role="alert">Halaman ini khusus admin.</p></div>;
    return <div className="tf-container tf-spacing-1">
        <div role="tablist" aria-label="Panel admin" className="d-flex flex-wrap gap_12 mb_24">{tabs.map(([id, label]) =>
            <button key={id} role="tab" type="button" aria-selected={tab === id} className={`tf-btn ${tab === id ? "btn-bg-1" : "btn-border"} btn-px-24`} onClick={() => setTab(id)}>{label}</button>)}</div>
        <div role="tabpanel">
            {tab === "periksa" && <Reviews />}
            {tab === "pemilik" && <Owners />}
            {tab === "laporan" && <Reports />}
            {tab === "induk" && <MasterData />}
            {tab === "riwayat" && <Audit />}
        </div>
    </div>;
}

function useList<T>(path: string) {
    const [items, setItems] = useState<T[] | null>(null);
    const [error, setError] = useState("");
    const load = useCallback(() => send<{ items: T[] }>("GET", path).then(r => r.ok ? setItems(r.data.items) : setError(r.detail)), [path]);
    useEffect(() => { load(); }, [load]);
    return { items, error, load };
}

function Reviews() {
    const { items, error } = useList<ReviewItem>("/admin/reviews");
    return <section aria-label="Antrean pemeriksaan">
        <p className="mb_16">Kos yang diajukan, perubahan data, dan foto baru. Buka kos untuk memeriksa lalu setujui atau minta perbaikan.</p>
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        {items?.length === 0 && <p>Tidak ada yang menunggu pemeriksaan.</p>}
        <ul>{items?.map(item => <li key={item.id} style={row} className="d-flex justify-content-between flex-wrap gap_8">
            <span><Link href={`/pemilik/kos/${item.id}`} className="link">{item.name}</Link> · {item.owner_name}</span>
            <span>{[item.status === "submitted" && "Pengajuan baru", item.pending_revision && "Perubahan data", item.pending_photos > 0 && `${item.pending_photos} foto baru`].filter(Boolean).join(" · ")}
                {item.submitted_at && ` · ${formatDate(item.submitted_at)}`}</span>
        </li>)}</ul>
    </section>;
}

function Owners() {
    const { items, error, load } = useList<AdminOwnerApplication>("/admin/owner-applications");
    const [message, setMessage] = useState("");
    const decide = async (id: number, action: "approve" | "reject", note: string) => {
        const result = await send("POST", `/admin/owner-applications/${id}/${action}`, { note });
        setMessage(result.ok ? "Tersimpan." : result.detail);
        if (result.ok) load();
    };
    return <section aria-label="Pengajuan pemilik">
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        {message && <p role="status" className="mb_12">{message}</p>}
        {items?.length === 0 && <p>Tidak ada pengajuan yang menunggu.</p>}
        <ul>{items?.map(item => <li key={item.user_id} style={row} className="d-grid gap_8">
            <span><strong>{item.name}</strong> · {item.phone} · diajukan {formatDate(item.created_at)}</span>
            {item.note && <span>“{item.note}”</span>}
            <form className="form-account d-flex flex-wrap gap_12" onSubmit={e => { e.preventDefault(); decide(item.user_id, "reject", String(new FormData(e.currentTarget).get("note"))); }}>
                <button type="button" className="tf-btn btn-bg-1 btn-px-24" onClick={() => decide(item.user_id, "approve", "")}>Setujui</button>
                <input name="note" aria-label={`Alasan menolak ${item.name}`} placeholder="Alasan menolak" style={{ flex: "1 1 200px" }} />
                <button type="submit" className="tf-btn btn-border btn-px-24">Tolak</button>
            </form>
        </li>)}</ul>
    </section>;
}

function Reports() {
    const { items, error, load } = useList<AdminReport>("/admin/reports");
    const [message, setMessage] = useState("");
    return <section aria-label="Laporan">
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        {message && <p role="status" className="mb_12">{message}</p>}
        {items?.length === 0 && <p>Tidak ada laporan terbuka.</p>}
        <ul>{items?.map(item => <li key={item.id} style={row} className="d-grid gap_8">
            <span><Link href={`/pemilik/kos/${item.property_id}`} className="link">{item.property_name}</Link> ({statusLabels[item.property_status]}) · {reportReasonLabels[item.reason] ?? item.reason} · oleh {item.reporter_name} · {formatDate(item.created_at)}</span>
            {item.note && <span>“{item.note}”</span>}
            <form className="form-account d-flex flex-wrap gap_12" onSubmit={async e => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const result = await send("POST", `/admin/reports/${item.id}/resolve`, { status: (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value"), note: f.get("note") });
                setMessage(result.ok ? "Laporan ditutup." : result.detail);
                if (result.ok) load();
            }}>
                <input name="note" aria-label="Catatan tindak lanjut" placeholder="Catatan tindak lanjut (wajib)" style={{ flex: "1 1 240px" }} />
                <button type="submit" value="resolved" className="tf-btn btn-bg-1 btn-px-24">Ditindaklanjuti</button>
                <button type="submit" value="dismissed" className="tf-btn btn-border btn-px-24">Tidak Terbukti</button>
            </form>
        </li>)}</ul>
    </section>;
}

function MasterData() {
    const [message, setMessage] = useState("");
    const [failed, setFailed] = useState(false);
    const [areas, setAreas] = useState<{ slug: string; name: string; regency: string; aliases?: string[] }[]>([]);
    const [amenities, setAmenities] = useState<{ scope: string; name: string }[]>([]);
    const [landmarks, setLandmarks] = useState<{ id: number; name: string; category: string }[]>([]);
    const loadAreas = () => {
        fetch("/api/v1/areas").then(r => r.json()).then(d => setAreas(d.items)).catch(() => undefined);
        fetch("/api/v1/amenities").then(r => r.json()).then(d => setAmenities(d.items)).catch(() => undefined);
        send<{ items: { id: number; name: string; category: string }[] }>("GET", "/admin/landmarks").then(r => r.ok && setLandmarks(r.data.items));
    };
    useEffect(() => { loadAreas(); }, []);
    const remove = async (body: Record<string, unknown>, label: string) => {
        if (!window.confirm(`Hapus ${label}?`)) return;
        const result = await send("POST", "/admin/master-data/remove", body);
        setFailed(!result.ok);
        setMessage(result.ok ? `${label} dihapus.` : result.detail);
        if (result.ok) loadAreas();
    };
    const del = (body: Record<string, unknown>, label: string) =>
        <button type="button" className="link" style={{ background: "none", border: 0, color: "#b42318" }} aria-label={`Hapus ${label}`} onClick={() => remove(body, label)}>hapus</button>;
    const submit = (kind: string) => async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
        const body: Record<string, unknown> = { kind, ...f };
        if (f.lat) Object.assign(body, { lat: Number(f.lat), lng: Number(f.lng) });
        const result = await send("POST", "/admin/master-data", body);
        setFailed(!result.ok);
        setMessage(result.ok ? "Tersimpan dan langsung berlaku." : result.detail);
        if (result.ok) { form.reset(); loadAreas(); }
    };
    const card = { border: "1px solid #e4e4e4", borderRadius: 12, padding: 16 } as const;
    return <section aria-label="Data induk" className="d-grid gap_20">
        {message && <p role={failed ? "alert" : "status"} style={failed ? errorStyle : undefined}>{message}</p>}
        <form style={card} className="form-account d-flex flex-wrap gap_12 align-items-end" onSubmit={submit("area")}>
            <strong style={{ flexBasis: "100%" }}>Kawasan baru</strong>
            <input name="name" aria-label="Nama kawasan" placeholder="Nama kawasan, mis. Kajhu" required />
            <select name="regency" aria-label="Kabupaten/kota" required defaultValue=""><option value="" disabled>Kabupaten/kota</option><option>Banda Aceh</option><option>Aceh Besar</option></select>
            <button type="submit" className="tf-btn btn-bg-1 btn-px-24">Tambah</button>
        </form>
        <form style={card} className="form-account d-flex flex-wrap gap_12 align-items-end" onSubmit={submit("alias")}>
            <strong style={{ flexBasis: "100%" }}>Alias kawasan (ejaan lain untuk pencarian)</strong>
            <select name="slug" aria-label="Kawasan" required defaultValue=""><option value="" disabled>Kawasan</option>{areas.map(a => <option key={a.slug} value={a.slug}>{a.name}</option>)}</select>
            <input name="alias" aria-label="Alias" placeholder="mis. Peurada" required />
            <button type="submit" className="tf-btn btn-bg-1 btn-px-24">Tambah</button>
        </form>
        <form style={card} className="form-account d-flex flex-wrap gap_12 align-items-end" onSubmit={submit("landmark")}>
            <strong style={{ flexBasis: "100%" }}>Tempat penting (untuk “Tempat Terdekat”)</strong>
            <input name="name" aria-label="Nama tempat" placeholder="Nama tempat" required />
            <select name="category" aria-label="Kategori" defaultValue="campus"><option value="campus">Kampus</option><option value="hospital">Rumah sakit</option><option value="other">Lainnya</option></select>
            <input name="lat" aria-label="Lintang" type="number" step="any" placeholder="Lintang, mis. 5.5692" required />
            <input name="lng" aria-label="Bujur" type="number" step="any" placeholder="Bujur, mis. 95.3712" required />
            <button type="submit" className="tf-btn btn-bg-1 btn-px-24">Tambah</button>
        </form>
        <form style={card} className="form-account d-flex flex-wrap gap_12 align-items-end" onSubmit={submit("amenity")}>
            <strong style={{ flexBasis: "100%" }}>Fasilitas atau aturan baru</strong>
            <select name="scope" aria-label="Lingkup" defaultValue="room"><option value="room">Fasilitas kamar</option><option value="shared">Fasilitas bersama</option><option value="rule">Aturan</option></select>
            <input name="name" aria-label="Nama fasilitas" placeholder="Nama" required />
            <button type="submit" className="tf-btn btn-bg-1 btn-px-24">Tambah</button>
        </form>
        <div style={card}>
            <strong className="d-block mb_12">Data saat ini</strong>
            <p className="mb_12">Kawasan dan fasilitas yang masih dipakai kos tidak bisa dihapus.</p>
            <ul className="d-grid gap_8 mb_16">{areas.map(a => <li key={a.slug}>
                <strong>{a.name}</strong> ({a.regency}) {del({ kind: "area", slug: a.slug }, `kawasan ${a.name}`)}
                {a.aliases?.length ? <> · alias: {a.aliases.map(alias => <span key={alias}>{alias} {del({ kind: "alias", slug: a.slug, alias }, `alias ${alias}`)} </span>)}</> : null}
            </li>)}</ul>
            <p className="mb_8"><strong>Tempat penting:</strong></p>
            <ul className="d-grid gap_8 mb_16">{landmarks.map(l => <li key={l.id}>{l.name} {del({ kind: "landmark", id: l.id }, l.name)}</li>)}</ul>
            <p className="mb_8"><strong>Fasilitas dan aturan:</strong></p>
            <p>{amenities.map(a => <span key={a.scope + a.name} className="d-inline-block me-3">{a.name} <small>({a.scope})</small> {del({ kind: "amenity", scope: a.scope, name: a.name }, a.name)}</span>)}</p>
        </div>
    </section>;
}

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
    return <section aria-label="Riwayat">
        <p className="mb_12">Catatan ini tidak bisa diubah atau dihapus dari aplikasi.</p>
        <ul>{items.map(e => <li key={e.id} style={row}>
            <strong>{e.action}</strong> · {e.actor_name ?? "Server"} · {e.target_type}{e.target_id ? ` #${e.target_id}` : ""} · {new Date(e.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
            {Object.keys(e.detail ?? {}).length > 0 && <code className="d-block" style={{ fontSize: 12, whiteSpace: "pre-wrap" }}>{JSON.stringify(e.detail)}</code>}
        </li>)}</ul>
        {!done && items.length > 0 && <button type="button" className="tf-btn btn-border btn-px-24 mt_12" onClick={() => more(items[items.length - 1].id)}>Muat lebih banyak</button>}
    </section>;
}
