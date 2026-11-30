"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { components } from "@/types/api";
import { loginHref, send, useMe, type User } from "@/lib/session";
import { listingHref } from "@/lib/api";
import { formatRupiah } from "@/lib/kos";
import { errorStyle, isStaff } from "@/lib/supply";
import { Empty, Head, Shell, Thumb } from "@/components/dashboard/Dashboard";

type Favorite = components["schemas"]["Favorite"];
const roleLabels: Record<string, string> = { seeker: "Pencari", owner: "Pemilik", admin: "Admin", superadmin: "Superadmin" };

export default function AccountPanel() {
    const [me, setMe] = useMe();
    const [favorites, setFavorites] = useState<Favorite[] | null>(null);
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (me === null) window.location.replace(loginHref("/akun"));
        if (me) send<{ items: Favorite[] }>("GET", "/me/favorites").then(result => setFavorites(result.ok ? result.data.items : []));
    }, [me]);

    if (!me) return <Shell title="Akun"><p role="status">Memuat akun…</p></Shell>;
    const staff = isStaff(me.roles);

    return <Shell title="Akun">
        <Head title="Akun Saya" subtitle="Kelola profil, kos tersimpan, dan keamanan akun.">
            <Link href="/pemilik" className="kk-btn primary">{staff || me.roles.includes("owner") ? "Dasbor Pemilik" : "Daftar sebagai pemilik kos"}</Link>
            {staff && <Link href="/admin" className="kk-btn">Panel Admin</Link>}
            <button type="button" className="kk-btn ghost" onClick={async () => {
                await send("POST", "/auth/logout");
                window.location.assign("/");
            }}>Keluar</button>
        </Head>

        <section className="kk-card" aria-labelledby="profil">
            <div className="kk-card-head">
                <h2 id="profil">Profil</h2>
                <ul className="d-flex flex-wrap gap_8" aria-label="Peran">{me.roles.map(role => <li key={role} className="kk-badge info">{roleLabels[role] ?? role}</li>)}</ul>
            </div>
            <p className="kk-meta mb_16"><span>Nomor HP: <b>{me.phone}</b></span>{!me.phone_verified && <span className="kk-badge warn">Belum diverifikasi</span>}</p>
            <form className="form-account d-flex gap_12 flex-wrap align-items-end" onSubmit={async event => {
                event.preventDefault();
                const result = await send<User>("PATCH", "/me", { name: new FormData(event.currentTarget).get("name") });
                if (result.ok) setMe(result.data);
                setMessage(result.ok ? "Nama disimpan." : result.detail);
            }}>
                <div style={{ flex: "1 1 240px" }}><label htmlFor="account-name" className="form-label mb_8">Nama</label>
                    <input id="account-name" name="name" defaultValue={me.name} maxLength={120} required /></div>
                <button type="submit" className="kk-btn">Simpan Nama</button>
            </form>
            {message && <p className="mt_12" role="status">{message}</p>}
        </section>

        <section className="kk-card" aria-labelledby="tersimpan">
            <h2 id="tersimpan">Kos Tersimpan</h2>
            {favorites === null ? <p role="status">Memuat…</p>
                : favorites.length === 0 ? <Empty title="Belum ada kos yang disimpan."><div className="mt_12"><Link href="/listing-topmap-grid" className="kk-btn ghost">Cari kos</Link></div></Empty>
                    : <ul className="kk-list">{favorites.map(item => <li key={item.id} className="kk-item">
                        <Thumb src={item.photo ?? "/images/kos/home-home-1.jpg"} />
                        <div className="kk-item-body">
                            <div className="kk-item-title"><Link href={listingHref(item.id, item.slug)}>{item.name}</Link></div>
                            <div className="kk-meta"><span>{item.area_name}</span>{item.price_monthly != null && <span className="kk-price">{formatRupiah(item.price_monthly)}/bulan</span>}</div>
                        </div>
                        <div className="kk-actions"><button type="button" className="kk-btn ghost" onClick={async () => {
                            const result = await send("DELETE", `/me/favorites/${item.id}`);
                            if (result.ok) setFavorites(favorites.filter(f => f.id !== item.id));
                        }}>Hapus</button></div>
                    </li>)}</ul>}
        </section>

        {me.roles.includes("superadmin") ? <AdminManager /> : <DeleteAccount />}
    </Shell>;
}

function DeleteAccount() {
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    return <section className="kk-card" style={{ borderColor: "#f3a3a3" }} aria-labelledby="hapus-akun">
        <h2 id="hapus-akun">Hapus Akun</h2>
        <p className="kk-small mb_16">Nama dan nomor HP dihapus, semua sesi dicabut, kos tersimpan dan catatan kontak dibuang, dan kos milik Anda diturunkan dari pencarian. Tindakan ini tidak bisa dibatalkan.</p>
        <form className="form-account d-flex gap_12 flex-wrap align-items-end" onSubmit={async event => {
            event.preventDefault();
            if (!window.confirm("Hapus akun secara permanen?")) return;
            setBusy(true);
            const result = await send("DELETE", "/me", { password: new FormData(event.currentTarget).get("password") });
            if (result.ok) { window.location.assign("/"); return; }
            setError(result.detail);
            setBusy(false);
        }}>
            <div style={{ flex: "1 1 240px" }}><label htmlFor="delete-password" className="form-label mb_8">Password untuk konfirmasi</label>
                <input id="delete-password" name="password" type="password" autoComplete="current-password" required /></div>
            <button type="submit" className="kk-btn danger" disabled={busy}>{busy ? "Menghapus…" : "Hapus Akun"}</button>
        </form>
        {error && <p className="mt_12" role="alert" style={errorStyle}>{error}</p>}
    </section>;
}

/** Hanya tampil untuk superadmin; API tetap memeriksa peran pada setiap permintaan. */
function AdminManager() {
    const [admins, setAdmins] = useState<User[] | null>(null);
    const [error, setError] = useState("");
    const load = () => send<{ items: User[] }>("GET", "/superadmin/admins").then(result => {
        if (result.ok) setAdmins(result.data.items);
        else setError(result.detail);
    });
    useEffect(() => { load(); }, []);
    return <section className="kk-card" aria-labelledby="kelola-admin">
        <h2 id="kelola-admin">Kelola Admin</h2>
        <p className="kk-small mb_16">Pengguna harus mendaftar lebih dulu. Semua perubahan tercatat di riwayat audit.</p>
        <form className="form-account d-flex gap_12 flex-wrap align-items-end mb_16" onSubmit={async event => {
            event.preventDefault();
            const form = event.currentTarget;
            const result = await send<User>("POST", "/superadmin/admins", { phone: new FormData(form).get("phone") });
            setError(result.ok ? "" : result.detail);
            if (result.ok) { form.reset(); load(); }
        }}>
            <div style={{ flex: "1 1 240px" }}><label htmlFor="admin-phone" className="form-label mb_8">Nomor HP pengguna</label>
                <input id="admin-phone" name="phone" type="tel" placeholder="081234567890" required /></div>
            <button type="submit" className="kk-btn">Jadikan Admin</button>
        </form>
        {error && <p className="mb_16" role="alert" style={errorStyle}>{error}</p>}
        {admins && <ul className="kk-list">{admins.map(admin => <li key={admin.id} className="kk-item no-thumb">
            <div className="kk-item-body">
                <div className="kk-item-title"><strong>{admin.name}</strong>{admin.roles.filter(r => r === "admin" || r === "superadmin").map(r => <span key={r} className="kk-badge info">{roleLabels[r]}</span>)}</div>
                <div className="kk-meta"><span>{admin.phone}</span></div>
            </div>
            {!admin.roles.includes("superadmin") && <div className="kk-actions"><button type="button" className="kk-btn danger" onClick={async () => {
                const result = await send("DELETE", `/superadmin/admins/${admin.id}`);
                setError(result.ok ? "" : result.detail);
                load();
            }}>Cabut</button></div>}
        </li>)}</ul>}
    </section>;
}
