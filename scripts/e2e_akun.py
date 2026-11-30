"""Uji ujung ke ujung akun: daftar, masuk, simpan, hubungi pemilik, laporan, keluar.

Butuh web di BASE_URL (bawaan http://localhost:3000) yang terhubung ke API berisi seed demo.
Membuat satu akun pencari dengan nomor acak.
"""
import os
import random
import re
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
DETAIL = "/kos/kos-putri-darussalam-1"
phone = "0812" + "".join(random.choices("0123456789", k=8))
password = "password-e2e-" + str(random.randint(1000, 9999))

with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(viewport={"width": 1280, "height": 900})
    # WhatsApp tidak benar-benar dibuka; cukup memastikan tautannya.
    context.route("https://wa.me/**", lambda route: route.fulfill(body="wa"))
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: "Content Security Policy" in m.text and errors.append("CSP: " + m.text))

    # Belum masuk: tombol mengarah ke login dan kembali ke kos yang sama.
    page.goto(BASE + DETAIL)
    page.get_by_role("button", name="Masuk untuk Hubungi via WhatsApp").click()
    page.wait_for_url(re.compile(r"/login\?next=%2Fkos%2F"))

    # Daftar.
    page.goto(f"{BASE}/register?next={DETAIL}")
    page.get_by_label("Nama Lengkap").fill("Uji E2E")
    page.get_by_label("Nomor HP").fill(phone)
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_label("Ulangi Password").fill(password + "x")
    page.get_by_role("button", name="Daftar").click()
    expect(page.locator("form [role=alert]")).to_have_text("Konfirmasi password tidak sama.")
    page.get_by_label("Ulangi Password").fill(password)
    page.get_by_role("button", name="Daftar").click()
    expect(page.locator("form [role=alert]")).to_contain_text("Setujui syarat layanan")
    page.get_by_label(re.compile("^Saya menyetujui")).check()
    page.get_by_role("button", name="Daftar").click()
    page.wait_for_url(BASE + DETAIL)
    expect(page.locator("header").get_by_role("link", name=re.compile("^Akun"))).to_be_visible()
    cookie = next(c for c in context.cookies() if c["name"] == "kk_session")
    assert cookie["httpOnly"] and cookie["sameSite"] == "Lax", cookie
    assert page.evaluate("document.cookie").find("kk_session") == -1, "cookie session terbaca JavaScript"

    # Simpan, hubungi, laporkan.
    expect(page.get_by_text("Menghubungi pemilik bukan pemesanan.")).to_be_visible()
    page.get_by_role("button", name="Simpan Kos").click()
    expect(page.get_by_role("button", name="Tersimpan")).to_be_visible()
    with context.expect_page() as popup:
        page.get_by_role("button", name="Hubungi via WhatsApp").click()
    wa = popup.value
    wa.wait_for_url(re.compile(r"^https://wa\.me/\d+\?text="))
    assert "kos-putri-darussalam-1" in wa.url, wa.url
    wa.close()
    page.get_by_role("button", name="Laporkan iklan ini").click()
    page.get_by_label("Alasan").select_option("sudah_penuh")
    page.get_by_label("Keterangan (opsional)").fill("Uji otomatis")
    page.get_by_role("button", name="Kirim Laporan").click()
    expect(page.get_by_role("status").filter(has_text="Laporan Anda akan diperiksa")).to_be_visible()
    page.get_by_role("button", name="Laporkan iklan ini").click()
    page.get_by_label("Alasan").select_option("lainnya")
    page.get_by_role("button", name="Kirim Laporan").click()
    expect(page.get_by_role("status").filter(has_text="sudah melaporkan")).to_be_visible()

    # Halaman akun: ubah nama, lihat dan hapus simpanan.
    page.goto(BASE + "/akun")
    page.get_by_label("Nama", exact=True).fill("Uji E2E Baru")
    page.get_by_role("button", name="Simpan Nama").click()
    expect(page.get_by_text("Nama disimpan.")).to_be_visible()
    expect(page.get_by_role("link", name="Kos Putri Darussalam")).to_be_visible()
    page.get_by_role("button", name="Hapus", exact=True).click()
    expect(page.get_by_text("Belum ada kos yang disimpan.")).to_be_visible()
    expect(page.get_by_role("heading", name="Kelola Admin")).to_have_count(0)

    # Keluar, lalu halaman akun meminta masuk.
    page.get_by_role("button", name="Keluar").click()
    page.wait_for_url(BASE + "/")
    expect(page.locator("header").get_by_role("link", name=re.compile("^Masuk"))).to_be_visible()
    page.goto(BASE + "/akun")
    page.wait_for_url(re.compile(r"/login\?next=%2Fakun"))

    # Password salah, lalu masuk; tujuan ke situs lain diabaikan.
    page.goto(BASE + "/login?next=https://evil.example")
    page.get_by_label("Nomor HP").fill(phone)
    page.get_by_label("Password", exact=True).fill("password-salah-sekali")
    page.get_by_role("button", name="Masuk").click()
    expect(page.locator("form [role=alert]")).to_have_text("Nomor HP atau password salah.")
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_role("button", name="Masuk").click()
    page.wait_for_url(BASE + "/akun")
    expect(page.get_by_text("Uji E2E Baru")).to_have_count(0)  # nama ada di input, bukan teks
    assert page.get_by_label("Nama", exact=True).input_value() == "Uji E2E Baru"

    # Fitur lama tetap berjalan untuk pengguna yang sudah masuk.
    page.goto(BASE + "/listing-topmap-grid")
    expect(page.get_by_role("status").filter(has_text="kos ditemukan")).to_have_text(re.compile(r"^12 kos ditemukan"))

    # Hapus akun: password salah ditolak; setelah dihapus, nomor tidak bisa masuk lagi.
    page.goto(BASE + "/akun")
    page.get_by_label("Password untuk konfirmasi").fill("password-salah-sekali")
    page.get_by_role("button", name="Hapus Akun").click()
    expect(page.get_by_role("alert").filter(has_text="Password salah.")).to_be_visible()
    page.get_by_label("Password untuk konfirmasi").fill(password)
    page.get_by_role("button", name="Hapus Akun").click()
    page.wait_for_url(BASE + "/")
    page.goto(BASE + "/login")
    page.get_by_label("Nomor HP").fill(phone)
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_role("button", name="Masuk").click()
    expect(page.locator("form [role=alert]")).to_have_text("Nomor HP atau password salah.")

    # Halaman hukum tersedia dan tertaut dari footer.
    for path, heading in [("/privacy-policy", "Kebijakan Privasi"), ("/syarat-layanan", "Syarat Layanan")]:
        page.goto(BASE + path)
        expect(page.get_by_role("heading", name=heading).first).to_be_visible()
        expect(page.locator(f"footer a[href='{path}']").first).to_be_attached()

    assert not errors, errors
    print("e2e akun lulus", phone)
    browser.close()
