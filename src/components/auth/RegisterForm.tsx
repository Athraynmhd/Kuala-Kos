"use client";
import { useState } from "react";
import Link from "next/link";
import { send, safeNext, type User } from "@/lib/session";

export default function RegisterForm() {
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    return <div className="tf-container tf-spacing-1"><div className="row justify-content-center"><div className="col-lg-6">
        <form className="form-account" noValidate onSubmit={async event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            if (form.get("password") !== form.get("confirm")) {
                setError("Konfirmasi password tidak sama.");
                return;
            }
            setBusy(true);
            setError("");
            const result = await send<User>("POST", "/auth/register", { name: form.get("name"), phone: form.get("phone"), password: form.get("password"), accept_terms: form.get("terms") === "on" });
            if (result.ok) {
                window.location.assign(safeNext(new URLSearchParams(window.location.search).get("next")));
                return;
            }
            setError(result.detail);
            setBusy(false);
        }}>
            <h3 className="text-center mb_24">Daftar di Kuala Kos</h3>
            <p className="mb_24">Akun dipakai untuk menyimpan kos, menghubungi pemilik, dan melaporkan iklan. Pemilik kos memakai akun yang sama, lalu mengajukan diri di halaman Pemilik.</p>
            <label htmlFor="register-name" className="form-label mb_8">Nama Lengkap</label>
            <fieldset className="mb_20"><input id="register-name" name="name" type="text" autoComplete="name" maxLength={120} placeholder="Masukkan nama lengkap" required /></fieldset>
            <label htmlFor="register-phone" className="form-label mb_8">Nomor HP</label>
            <fieldset className="mb_20"><input id="register-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Contoh: 081234567890" required /></fieldset>
            <label htmlFor="register-password" className="form-label mb_8">Password</label>
            <fieldset className="mb_8"><input id="register-password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} placeholder="Minimal 10 karakter" required /></fieldset>
            <p className="mb_20 text-body-default">Gunakan minimal 10 karakter. Kalimat pendek yang mudah Anda ingat lebih aman daripada kata acak yang pendek.</p>
            <label htmlFor="register-confirm" className="form-label mb_8">Ulangi Password</label>
            <fieldset className="mb_20"><input id="register-confirm" name="confirm" type="password" autoComplete="new-password" required /></fieldset>
            <label className="d-flex gap_8 mb_20" style={{ alignItems: "flex-start" }}>
                <input name="terms" type="checkbox" required style={{ marginTop: 4 }} />
                <span>Saya menyetujui <Link href="/syarat-layanan" className="link" target="_blank">Syarat Layanan</Link> dan <Link href="/privacy-policy" className="link" target="_blank">Kebijakan Privasi</Link>.</span>
            </label>
            {error && <p className="mb_20" role="alert" style={{ color: "#b42318" }}>{error}</p>}
            <button type="submit" className="tf-btn btn-bg-1 w-full" disabled={busy}><span>{busy ? "Memproses…" : "Daftar"}</span></button>
            <p className="mt_20 text-center">Sudah punya akun? <Link href="/login" className="link">Masuk</Link></p>
        </form>
    </div></div></div>;
}
