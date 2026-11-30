"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { loginHref, send, useMe, type User } from "@/lib/session";
import { errorStyle, isStaff, photoCategories, statusLabels, type OwnerDetail, type OwnerRoom, type PropertyInput, type RoomInput } from "@/lib/supply";
import { formatDate, formatRupiah } from "@/lib/kos";
import AdminActions from "@/components/owner/AdminActions";
import { Head, Shell, StatusBadge } from "@/components/dashboard/Dashboard";

const LocationPicker = dynamic(() => import("@/components/owner/LocationPicker"), { ssr: false });

type Amenity = { scope: string; name: string };
type Area = { slug: string; name: string };

/** Angka dari isian; kosong berarti belum diketahui (null), bukan nol. */
const num = (v: FormDataEntryValue | null) => (v === null || String(v).trim() === "" ? null : Number(v));
const tri = (v: FormDataEntryValue | null) => (v === "ya" ? true : v === "tidak" ? false : null);
const triValue = (v: boolean | null | undefined) => (v === true ? "ya" : v === false ? "tidak" : "");

export default function PropertyEditor({ id }: { id: string }) {
    const [me] = useMe();
    const [detail, setDetail] = useState<OwnerDetail | null>(null);
    const [amenities, setAmenities] = useState<Amenity[]>([]);
    const [areas, setAreas] = useState<Area[]>([]);
    const [error, setError] = useState("");
    const isNew = id === "baru";

    const load = useCallback(async () => {
        if (isNew) return;
        const result = await send<OwnerDetail>("GET", `/owner/properties/${id}`);
        if (result.ok) setDetail(result.data); else setError(result.detail);
    }, [id, isNew]);

    useEffect(() => {
        if (me === null) window.location.replace(loginHref(`/pemilik/kos/${id}`));
        if (!me) return;
        load();
        fetch("/api/v1/amenities").then(r => r.json()).then(d => setAmenities(d.items)).catch(() => undefined);
        fetch("/api/v1/areas").then(r => r.json()).then(d => setAreas(d.items)).catch(() => undefined);
    }, [me, id, load]);

    if (!me) return <Shell title="Kelola Kos"><p role="status">Memuat…</p></Shell>;
    if (!isNew && !detail) return <Shell title="Kelola Kos"><p role={error ? "alert" : "status"} style={error ? errorStyle : undefined}>{error || "Memuat…"}</p></Shell>;

    const staff = isStaff(me.roles);
    const approvedPhotos = detail?.photos.length ?? 0;
    // Kemajuan pengisian, ditampilkan seperti langkah checkout.
    const steps = isNew ? [] : [
        { anchor: "data", label: "Lokasi & Data", done: true },
        { anchor: "kamar", label: "Tipe Kamar & Harga", done: (detail?.rooms.length ?? 0) > 0 },
        { anchor: "foto", label: `Foto (${approvedPhotos}/4)`, done: approvedPhotos >= 4 },
        { anchor: "kirim", label: "Periksa & Kirim", done: detail?.status !== "draft" && detail?.status !== "needs_revision" },
    ];
    return <Shell title="Kelola Kos">
        <div className="d-grid gap_8">
            <p className="d-flex flex-wrap gap_16"><Link href="/pemilik" className="link">← Kos Saya</Link>{staff && <Link href="/admin?tab=periksa" className="link">← Antrean pemeriksaan</Link>}</p>
            <Head title={isNew ? "Tambah Kos" : detail!.name} subtitle={detail && <span className="d-inline-flex flex-wrap align-items-center gap_8"><StatusBadge status={detail.status} />{areas.find(a => a.slug === detail.area_slug)?.name}
                {detail.status === "published" && <Link href={`/kos/${detail.slug}-${detail.id}`} className="link" target="_blank">Lihat halaman publik</Link>}</span>} />
            {detail?.review_note && <p className="kk-note" role="alert">Catatan admin: {detail.review_note}</p>}
        </div>
        {steps.length > 0 && <nav aria-label="Langkah" className="kk-tabs">{steps.map((step, i) =>
            <a key={step.anchor} href={`#${step.anchor}`} className={`kk-tab${step.done ? " done" : ""}`} style={{ textDecoration: "none" }}>{step.done ? "✓" : i + 1} {step.label}{step.done && <span className="visually-hidden"> (selesai)</span>}</a>)}</nav>}
        {detail && staff && <AdminActions detail={detail} onDone={load} />}
        <DataStep me={me} detail={detail} areas={areas} amenities={amenities} onSaved={newId => newId ? window.location.assign(`/pemilik/kos/${newId}`) : load()} />
        {detail && <RoomsStep detail={detail} amenities={amenities.filter(a => a.scope === "room")} onChange={load} />}
        {detail && <PhotosStep detail={detail} onChange={load} />}
        {detail && <SubmitStep detail={detail} onChange={load} />}
    </Shell>;
}

function DataStep({ me, detail, areas, amenities, onSaved }: { me: User; detail: OwnerDetail | null; areas: Area[]; amenities: Amenity[]; onSaved: (newId?: number) => void }) {
    const [point, setPoint] = useState(detail ? { lat: detail.lat, lng: detail.lng } : null);
    const [message, setMessage] = useState("");
    const [failed, setFailed] = useState(false);
    // Tombol dinonaktifkan selama menyimpan agar klik ganda tidak membuat dua draf.
    const [saving, setSaving] = useState(false);
    const staff = isStaff(me.roles);
    const pending = detail?.pending_revision as Partial<PropertyInput> | null | undefined;
    const reviewed = detail && (detail.status === "published" || detail.status === "suspended");

    return <section id="data" className="kk-card" aria-labelledby="data-title">
        <h5 id="data-title" className="mb_8">1. Lokasi & Data Kos</h5>
        {reviewed && <p className="mb_16">Perubahan nama, alamat, kawasan, tipe, atau titik akan diperiksa admin dulu; data lama tetap tayang. Deskripsi dan fasilitas langsung berlaku.</p>}
        {pending && <p className="mb_16" role="status">Menunggu pemeriksaan: nama “{pending.name}”, alamat “{pending.address}”.</p>}
        <form className="form-account d-grid gap_16" onSubmit={async event => {
            event.preventDefault();
            if (!point) { setFailed(true); return setMessage("Pilih titik lokasi di peta."); }
            const f = new FormData(event.currentTarget);
            const body: Record<string, unknown> = {
                name: f.get("name"), area_slug: f.get("area_slug"), gender: f.get("gender"), address: f.get("address"), description: f.get("description") ?? "",
                lat: point.lat, lng: point.lng, shared_amenities: f.getAll("shared"), rules: f.getAll("rule"),
            };
            if (!detail && staff && f.get("owner_phone")) Object.assign(body, { owner_phone: f.get("owner_phone"), consent: f.get("consent") === "on" });
            setSaving(true);
            const result = detail ? await send<{ pending_review: boolean }>("PUT", `/owner/properties/${detail.id}`, body) : await send<{ id: number }>("POST", "/owner/properties", body);
            setFailed(!result.ok);
            if (!result.ok) { setSaving(false); return setMessage(result.detail); }
            setSaving(false);
            setMessage(detail && (result.data as { pending_review: boolean }).pending_review ? "Tersimpan. Perubahan utama menunggu pemeriksaan admin." : "Tersimpan.");
            onSaved(detail ? undefined : (result.data as { id: number }).id);
        }}>
            {!detail && staff && <fieldset className="d-grid gap_8" style={{ border: "1px dashed #c4c4c4", borderRadius: 8, padding: 12 }}>
                <legend className="form-label">Isi atas nama pemilik (khusus admin)</legend>
                <label htmlFor="owner-phone">Nomor HP pemilik yang sudah disetujui (kosongkan bila untuk diri sendiri)</label>
                <input id="owner-phone" name="owner_phone" type="tel" />
                <label className="d-flex gap_8"><input type="checkbox" name="consent" style={{ width: 18, height: 18, appearance: "auto" }} />Pemilik sudah menyetujui saya mengisi data ini</label>
            </fieldset>}
            <div><label htmlFor="kos-name" className="form-label mb_8">Nama kos</label>
                <input id="kos-name" name="name" required minLength={3} maxLength={150} defaultValue={pending?.name ?? detail?.name} /></div>
            <div className="tf-grid-layout md-col-2 gap_16">
                <div><label htmlFor="kos-area" className="form-label mb_8">Kawasan</label>
                    <select id="kos-area" name="area_slug" required defaultValue={pending?.area_slug ?? detail?.area_slug ?? ""}>
                        <option value="" disabled>Pilih kawasan</option>
                        {areas.map(a => <option key={a.slug} value={a.slug}>{a.name}</option>)}
                    </select></div>
                <div><label htmlFor="kos-gender" className="form-label mb_8">Tipe kos</label>
                    <select id="kos-gender" name="gender" required defaultValue={pending?.gender ?? detail?.gender ?? ""}>
                        <option value="" disabled>Pilih</option><option value="putra">Putra</option><option value="putri">Putri</option>
                    </select></div>
            </div>
            <div><label htmlFor="kos-address" className="form-label mb_8">Alamat lengkap (tidak ditampilkan ke publik)</label>
                <input id="kos-address" name="address" required minLength={5} maxLength={300} defaultValue={pending?.address ?? detail?.address} /></div>
            <div><span className="form-label mb_8 d-block">Titik lokasi</span><LocationPicker value={point} onChange={setPoint} /></div>
            <div><label htmlFor="kos-desc" className="form-label mb_8">Deskripsi</label>
                <textarea id="kos-desc" name="description" rows={4} maxLength={2000} defaultValue={detail?.description} /></div>
            <Checks legend="Fasilitas bersama" name="shared" items={amenities.filter(a => a.scope === "shared")} checked={detail?.shared_amenities} />
            <Checks legend="Aturan dan akses" name="rule" items={amenities.filter(a => a.scope === "rule")} checked={detail?.rules} />
            {message && <p role={failed ? "alert" : "status"} style={failed ? errorStyle : undefined}>{message}</p>}
            <button type="submit" className="kk-btn primary" disabled={saving}><span>{saving ? "Menyimpan…" : detail ? "Simpan Data" : "Buat Draf"}</span></button>
        </form>
    </section>;
}

function Checks({ legend, name, items, checked }: { legend: string; name: string; items: Amenity[]; checked?: string[] }) {
    return <fieldset><legend className="form-label mb_8">{legend}</legend>
        <div className="d-flex flex-wrap gap_16">{items.map(item => <label key={item.name} className="d-flex gap_8 align-items-center">
            <input type="checkbox" name={name} value={item.name} defaultChecked={checked?.includes(item.name)} style={{ width: 18, height: 18, appearance: "auto" }} />{item.name}
        </label>)}</div>
    </fieldset>;
}

function RoomsStep({ detail, amenities, onChange }: { detail: OwnerDetail; amenities: Amenity[]; onChange: () => void }) {
    const [editing, setEditing] = useState<OwnerRoom | "new" | null>(detail.rooms.length === 0 ? "new" : null);
    const [message, setMessage] = useState("");
    return <section id="kamar" className="kk-card" aria-labelledby="kamar-title">
        <h5 id="kamar-title" className="mb_8">2. Tipe Kamar, Harga & Stok</h5>
        <p className="mb_16">Harga dan stok langsung berlaku. Perbarui stok minimal tiap 10 hari agar kos tetap tampil sebagai tersedia.</p>
        <ul className="d-grid gap_16 mb_16">{detail.rooms.map(room => <li key={room.id} className="d-grid gap_8" style={{ borderBottom: "1px solid #eee", paddingBottom: 12 }}>
            <div className="d-flex justify-content-between flex-wrap gap_8">
                <strong>{room.name}</strong>
                <span>{room.prices.monthly !== undefined && `${formatRupiah(room.prices.monthly)}/bulan`}</span>
            </div>
            <form className="form-account d-flex flex-wrap gap_12 align-items-end" onSubmit={async event => {
                event.preventDefault();
                const result = await send("PATCH", `/owner/rooms/${room.id}/availability`, { available_rooms: num(new FormData(event.currentTarget).get("available")) });
                setMessage(result.ok ? `Stok ${room.name} tersimpan.` : result.detail);
                if (result.ok) onChange();
            }}>
                <div><label htmlFor={`stock-${room.id}`} className="form-label mb_8">Kamar tersedia</label>
                    <input id={`stock-${room.id}`} name="available" type="number" min={0} max={500} required defaultValue={room.available_rooms ?? ""} style={{ width: 120 }} /></div>
                <button type="submit" className="kk-btn" aria-label={`Simpan Stok ${room.name}`}><span>Simpan Stok</span></button>
                <span>{room.availability_confirmed_at ? `Dikonfirmasi ${formatDate(room.availability_confirmed_at)}` : "Belum dikonfirmasi"}</span>
            </form>
            <div className="d-flex gap_12">
                <button type="button" className="link" style={{ background: "none", border: 0 }} onClick={() => setEditing(room)}>Ubah detail</button>
                <button type="button" className="link" style={{ background: "none", border: 0, color: "#b42318" }} onClick={async () => {
                    const result = await send("DELETE", `/owner/rooms/${room.id}`);
                    setMessage(result.ok ? "Tipe kamar dihapus." : result.detail);
                    if (result.ok) onChange();
                }}>Hapus</button>
            </div>
        </li>)}</ul>
        {message && <p className="mb_16" role="status">{message}</p>}
        {editing ? <RoomForm propertyId={detail.id} room={editing === "new" ? null : editing} amenities={amenities} onDone={() => { setEditing(null); onChange(); }} onCancel={detail.rooms.length ? () => setEditing(null) : undefined} />
            : <button type="button" className="kk-btn ghost" onClick={() => setEditing("new")}>Tambah Tipe Kamar</button>}
    </section>;
}

function RoomForm({ propertyId, room, amenities, onDone, onCancel }: { propertyId: number; room: OwnerRoom | null; amenities: Amenity[]; onDone: () => void; onCancel?: () => void }) {
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const field = (id: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) =>
        <div><label htmlFor={id} className="form-label mb_8">{label}</label><input id={id} {...props} /></div>;
    return <form className="form-account d-grid gap_16" style={{ background: "#f7f8f6", borderRadius: 12, padding: 16 }} onSubmit={async event => {
        event.preventDefault();
        const f = new FormData(event.currentTarget);
        const prices: Record<string, number> = {};
        for (const p of ["monthly", "six_months", "yearly"]) { const v = num(f.get(p)); if (v !== null) prices[p] = v; }
        const body: RoomInput = {
            name: String(f.get("name")), width_m: num(f.get("width")), length_m: num(f.get("length")),
            bathroom: (f.get("bathroom") || null) as RoomInput["bathroom"], electricity_included: tri(f.get("electricity")), water_included: tri(f.get("water")),
            deposit: num(f.get("deposit")), minimum_months: num(f.get("minimum")), other_fees: String(f.get("other") ?? "").trim() || null,
            available_rooms: num(f.get("available")), prices, amenities: f.getAll("amenity").map(String),
        };
        setSaving(true);
        const result = room ? await send("PUT", `/owner/rooms/${room.id}`, body) : await send("POST", `/owner/properties/${propertyId}/rooms`, body);
        setSaving(false);
        if (result.ok) onDone(); else setError(result.detail);
    }}>
        <h6>{room ? `Ubah ${room.name}` : "Tipe kamar baru"}</h6>
        <div className="tf-grid-layout md-col-3 gap_16">
            {field("room-name", "Nama tipe", { name: "name", required: true, maxLength: 80, defaultValue: room?.name ?? "Standar" })}
            {field("room-width", "Lebar (m)", { name: "width", type: "number", step: "0.1", min: 1, max: 20, defaultValue: room?.width_m ?? "" })}
            {field("room-length", "Panjang (m)", { name: "length", type: "number", step: "0.1", min: 1, max: 20, defaultValue: room?.length_m ?? "" })}
            {field("room-monthly", "Harga per bulan (Rp)", { name: "monthly", type: "number", min: 50000, step: 1000, required: true, defaultValue: room?.prices.monthly ?? "" })}
            {field("room-six", "Harga 6 bulan (opsional)", { name: "six_months", type: "number", min: 50000, step: 1000, defaultValue: room?.prices.six_months ?? "" })}
            {field("room-year", "Harga tahunan (opsional)", { name: "yearly", type: "number", min: 50000, step: 1000, defaultValue: room?.prices.yearly ?? "" })}
            {field("room-available", "Kamar tersedia", { name: "available", type: "number", min: 0, max: 500, defaultValue: room?.available_rooms ?? "" })}
            {field("room-deposit", "Uang jaminan (Rp, 0 bila tidak ada)", { name: "deposit", type: "number", min: 0, step: 1000, defaultValue: room?.deposit ?? "" })}
            {field("room-minimum", "Minimal sewa (bulan)", { name: "minimum", type: "number", min: 1, max: 24, defaultValue: room?.minimum_months ?? "" })}
            <div><label htmlFor="room-bath" className="form-label mb_8">Kamar mandi</label>
                <select id="room-bath" name="bathroom" defaultValue={room?.bathroom ?? ""}><option value="">Belum diisi</option><option value="inside">Di dalam kamar</option><option value="shared">Bersama</option></select></div>
            <div><label htmlFor="room-elec" className="form-label mb_8">Listrik termasuk sewa?</label>
                <select id="room-elec" name="electricity" defaultValue={triValue(room?.electricity_included)}><option value="">Belum diisi</option><option value="ya">Ya</option><option value="tidak">Tidak</option></select></div>
            <div><label htmlFor="room-water" className="form-label mb_8">Air termasuk sewa?</label>
                <select id="room-water" name="water" defaultValue={triValue(room?.water_included)}><option value="">Belum diisi</option><option value="ya">Ya</option><option value="tidak">Tidak</option></select></div>
        </div>
        {field("room-other", "Biaya lain (opsional)", { name: "other", maxLength: 300, defaultValue: room?.other_fees ?? "", placeholder: "Contoh: sampah Rp20.000/bulan" })}
        <Checks legend="Fasilitas kamar" name="amenity" items={amenities} checked={room?.amenities} />
        {error && <p role="alert" style={errorStyle}>{error}</p>}
        <div className="d-flex gap_12"><button type="submit" className="kk-btn primary" disabled={saving}><span>{saving ? "Menyimpan…" : "Simpan Tipe Kamar"}</span></button>
            {onCancel && <button type="button" className="kk-btn ghost" onClick={onCancel}>Batal</button>}</div>
    </form>;
}

function PhotosStep({ detail, onChange }: { detail: OwnerDetail; onChange: () => void }) {
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    return <section id="foto" className="kk-card" aria-labelledby="foto-title">
        <h5 id="foto-title" className="mb_8">3. Foto</h5>
        <p className="mb_16">Minimal 4 foto asli, termasuk depan bangunan dan kamar. JPEG, PNG, atau WebP maksimal 10 MB. Data lokasi di dalam foto dihapus otomatis.</p>
        <ul className="tf-grid-layout md-col-4 gap_12 mb_16">{detail.photos.map(photo => <li key={photo.id} className="d-grid gap_4">
            {/* Pratinjau langsung dari API; tidak perlu dioptimasi. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={photoCategories.find(c => c[0] === photo.category)?.[1] ?? "Foto"} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 8 }} />
            <span>{photoCategories.find(c => c[0] === photo.category)?.[1]}{photo.status === "pending" && " · menunggu pemeriksaan"}</span>
            <button type="button" className="link" style={{ background: "none", border: 0, color: "#b42318", justifySelf: "start" }} onClick={async () => {
                const result = await send("DELETE", `/owner/photos/${photo.id}`);
                setMessage(result.ok ? "Foto dihapus." : result.detail);
                if (result.ok) onChange();
            }}>Hapus</button>
        </li>)}</ul>
        <form className="form-account d-flex flex-wrap gap_12 align-items-end" onSubmit={async event => {
            event.preventDefault();
            const form = event.currentTarget;
            setBusy(true);
            const response = await fetch(`/api/v1/owner/properties/${detail.id}/photos`, { method: "POST", body: new FormData(form), credentials: "same-origin" }).catch(() => null);
            const data = await response?.json().catch(() => null);
            setBusy(false);
            if (response?.ok) { form.reset(); setMessage("Foto diunggah."); onChange(); }
            else setMessage(response?.status === 413 ? "Ukuran foto maksimal 10 MB." : data?.detail ?? "Foto gagal diunggah.");
        }}>
            <div><label htmlFor="photo-file" className="form-label mb_8">Berkas foto</label>
                <input id="photo-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" required /></div>
            <div><label htmlFor="photo-cat" className="form-label mb_8">Jenis foto</label>
                <select id="photo-cat" name="category" required defaultValue="">{[<option key="" value="" disabled>Pilih</option>, ...photoCategories.map(([v, l]) => <option key={v} value={v}>{l}</option>)]}</select></div>
            <button type="submit" className="kk-btn" disabled={busy}><span>{busy ? "Mengunggah…" : "Unggah"}</span></button>
        </form>
        {message && <p className="mt_12" role="status">{message}</p>}
    </section>;
}

function SubmitStep({ detail, onChange }: { detail: OwnerDetail; onChange: () => void }) {
    const [message, setMessage] = useState("");
    const canSubmit = detail.status === "draft" || detail.status === "needs_revision";
    return <section id="kirim" className="kk-card" aria-labelledby="kirim-title">
        <h5 id="kirim-title" className="mb_8">4. Periksa & Kirim</h5>
        {detail.status === "submitted" ? <p>Kos sedang diperiksa admin. Mengubah data akan mengembalikannya menjadi draf.</p>
            : !canSubmit ? <p>Kos sudah {statusLabels[detail.status].toLowerCase()}.</p>
                : detail.incomplete ? <p role="status">Belum bisa dikirim: {detail.incomplete}</p>
                    : <button type="button" className="kk-btn primary" onClick={async () => {
                        const result = await send("POST", `/owner/properties/${detail.id}/submit`);
                        setMessage(result.ok ? "Terkirim. Admin akan memeriksa data dan foto." : result.detail);
                        if (result.ok) onChange();
                    }}><span>Kirim untuk Diperiksa</span></button>}
        {message && <p className="mt_12" role="status">{message}</p>}
    </section>;
}
