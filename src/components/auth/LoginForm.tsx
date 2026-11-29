"use client";
import { useState } from "react";
import Link from "next/link";
import { send, safeNext, type User } from "@/lib/session";

export default function LoginForm() {
    const [show, setShow] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const next = () => safeNext(new URLSearchParams(window.location.search).get("next"));
    return <div className="tf-container tf-spacing-1"><div className="row justify-content-center"><div className="col-lg-6">
        <form className="form-account" noValidate onSubmit={async event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            setBusy(true);
            setError("");
            const result = await send<User>("POST", "/auth/login", { phone: form.get("phone"), password: form.get("password") });
            if (result.ok) {
                // Muat ulang penuh agar header dan halaman lain membaca session baru.
                window.location.assign(next());
                return;
            }
            setError(result.detail);
            setBusy(false);
        }}>
            <h3 className="text-center mb_24">Masuk ke Kuala Kos</h3>
            <label htmlFor="login-phone" className="form-label mb_8">Nomor HP</label>
            <fieldset className="mb_20"><input id="login-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Contoh: 081234567890" required /></fieldset>
            <label htmlFor="login-password" className="form-label mb_8">Password</label>
            <fieldset className="mb_20"><input id="login-password" name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan password" required /></fieldset>
            <label className="d-flex gap_8 mb_20"><input type="checkbox" checked={show} onChange={event => setShow(event.target.checked)} style={{ width: 18, height: 18, appearance: "auto" }} />Tampilkan password</label>
            {error && <p className="mb_20" role="alert" style={{ color: "#b42318" }}>{error}</p>}
            <button type="submit" className="tf-btn btn-bg-1 w-full" disabled={busy}><span>{busy ? "Memproses…" : "Masuk"}</span></button>
            <p className="mt_20 text-center">Belum punya akun? <Link href="/register" className="link">Daftar</Link></p>
        </form>
    </div></div></div>;
}
