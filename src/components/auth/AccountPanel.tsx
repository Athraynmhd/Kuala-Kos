"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { components } from "@/types/api";
import { loginHref, send, useMe, type User } from "@/lib/session";
import { listingHref } from "@/lib/api";
import { formatRupiah } from "@/lib/kos";

type Favorite = components["schemas"]["Favorite"];
const roleLabels: Record<string, string> = { seeker: "Pencari", owner: "Pemilik", admin: "Admin", superadmin: "Superadmin" };
const errorStyle = { color: "#b42318" };

export default function AccountPanel() {
    const [me, setMe] = useMe();
    const [favorites, setFavorites] = useState<Favorite[] | null>(null);
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (me === null) window.location.replace(loginHref("/akun"));
        if (me) send<{ items: Favorite[] }>("GET", "/me/favorites").then(result => setFavorites(result.ok ? result.data.items : []));
    }, [me]);

    if (!me) return <div className="tf-container tf-spacing-1"><p role="status">Memuat akun…</p></div>;

    return <div className="tf-container tf-spacing-1"><div className="row justify-content-center"><div className="col-lg-8 d-grid gap_40">
        <section aria-labelledby="profil">
            <h4 id="profil" className="mb_16">Profil</h4>
            <p className="mb_8">Nomor HP: <strong>{me.phone}</strong> {!me.phone_verified && <span className="text_secondary-color">(belum diverifikasi)</span>}</p>
            <p className="mb_16">Peran: {me.roles.map(role => roleLabels[role] ?? role).join(", ")}</p>
            <p className="mb_16 d-flex flex-wrap gap_16">
                <Link href="/pemilik" className="link">{me.roles.includes("owner") ? "Dasbor Pemilik" : "Daftar sebagai pemilik kos"}</Link>
                {(me.roles.includes("admin") || me.roles.includes("superadmin")) && <Link href="/admin" className="link">Panel Admin</Link>}
            </p>
            <form className="form-account d-flex gap_12 flex-wrap align-items-end" onSubmit={async event => {
                event.preventDefault();
                const result = await send<User>("PATCH", "/me", { name: new FormData(event.currentTarget).get("name") });
                if (result.ok) setMe(result.data);
                setMessage(result.ok ? "Nama disimpan." : result.detail);
            }}>
                <div style={{ flex: "1 1 240px" }}><label htmlFor="account-name" className="form-label mb_8">Nama</label>
                    <fieldset><input id="account-name" name="name" defaultValue={me.name} maxLength={120} required /></fieldset></div>
                <button type="submit" className="tf-btn btn-bg-1 btn-px-28"><span>Simpan Nama</span></button>
            </form>
            {message && <p className="mt_12" role="status">{message}</p>}
        </section>

        <section aria-labelledby="tersimpan">
            <h4 id="tersimpan" className="mb_16">Kos Tersimpan</h4>
            {favorites === null ? <p role="status">Memuat…</p> : favorites.length === 0 ? <p>Belum ada kos yang disimpan. <Link href="/listing-topmap-grid" className="link">Cari kos</Link></p> :
                <ul className="d-grid gap_16">{favorites.map(item => <li key={item.id} className="d-flex gap_16 align-items-center">
                    <Image src={item.photo ?? "/images/kos/home-home-1.jpg"} alt="" width={96} height={72} style={{ objectFit: "cover", borderRadius: 8 }} />
                    <div style={{ flex: 1 }}><Link href={listingHref(item.id, item.slug)} className="link h6">{item.name}</Link>
                        <p>{item.area_name}{item.price_monthly != null && ` · ${formatRupiah(item.price_monthly)}/bulan`}</p></div>
                    <button type="button" className="tf-btn btn-border btn-px-24" onClick={async () => {
                        const result = await send("DELETE", `/me/favorites/${item.id}`);
                        if (result.ok) setFavorites(favorites.filter(f => f.id !== item.id));
                    }}>Hapus</button>
                </li>)}</ul>}
        </section>

        {me.roles.includes("superadmin") && <AdminManager />}

        {!me.roles.includes("superadmin") && <DeleteAccount />}

        <div><button type="button" className="tf-btn btn-border btn-px-28" onClick={async () => {
            await send("POST", "/auth/logout");
            window.location.assign("/");
        }}>Keluar</button></div>
    </div></div></div>;
}

function DeleteAccount() {
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    return <section aria-labelledby="hapus-akun">
        <h4 id="hapus-akun" className="mb_8">Hapus Akun</h4>
        <p className="mb_16">Nama dan nomor HP dihapus, semua sesi dicabut, kos tersimpan dan catatan kontak dibuang, dan kos milik Anda diturunkan dari pencarian. Tindakan ini tidak bisa dibatalkan.</p>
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
                <fieldset><input id="delete-password" name="password" type="password" autoComplete="current-password" required /></fieldset></div>
            <button type="submit" className="tf-btn btn-border btn-px-28" disabled={busy}><span>{busy ? "Menghapus…" : "Hapus Akun"}</span></button>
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
    return <section aria-labelledby="kelola-admin">
        <h4 id="kelola-admin" className="mb_8">Kelola Admin</h4>
        <p className="mb_16">Pengguna harus mendaftar lebih dulu. Semua perubahan tercatat di riwayat audit.</p>
        <form className="form-account d-flex gap_12 flex-wrap align-items-end mb_20" onSubmit={async event => {
            event.preventDefault();
            const form = event.currentTarget;
            const result = await send<User>("POST", "/superadmin/admins", { phone: new FormData(form).get("phone") });
            setError(result.ok ? "" : result.detail);
            if (result.ok) { form.reset(); load(); }
        }}>
            <div style={{ flex: "1 1 240px" }}><label htmlFor="admin-phone" className="form-label mb_8">Nomor HP pengguna</label>
                <fieldset><input id="admin-phone" name="phone" type="tel" placeholder="081234567890" required /></fieldset></div>
            <button type="submit" className="tf-btn btn-bg-1 btn-px-28"><span>Jadikan Admin</span></button>
        </form>
        {error && <p className="mb_16" role="alert" style={errorStyle}>{error}</p>}
        {admins && <ul className="d-grid gap_12">{admins.map(admin => <li key={admin.id} className="d-flex justify-content-between gap_16 align-items-center">
            <span><strong>{admin.name}</strong> · {admin.phone} · {admin.roles.filter(r => r === "admin" || r === "superadmin").map(r => roleLabels[r]).join(", ")}</span>
            {!admin.roles.includes("superadmin") && <button type="button" className="tf-btn btn-border btn-px-24" onClick={async () => {
                const result = await send("DELETE", `/superadmin/admins/${admin.id}`);
                setError(result.ok ? "" : result.detail);
                load();
            }}>Cabut</button>}
        </li>)}</ul>}
    </section>;
}
