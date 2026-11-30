"""Uji ujung ke ujung pasokan: pemilik mengajukan, memasang kos, admin memeriksa, kos tayang.

Butuh web di BASE_URL terhubung ke API, dan superadmin yang dibuat lewat CLI
(SUPERADMIN_PHONE dan SUPERADMIN_PASSWORD).
"""
import base64
import os
import random
import re
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
SA_PHONE, SA_PASSWORD = os.environ["SUPERADMIN_PHONE"], os.environ["SUPERADMIN_PASSWORD"]
suffix = "".join(random.choices("0123456789", k=6))
kos_name = f"Kos Uji Pasokan {suffix}"


def login(page, phone, password):
    page.goto(BASE + "/login")
    page.get_by_label("Nomor HP").fill(phone)
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_role("button", name="Masuk").click()
    page.wait_for_url(BASE + "/akun")


def register(page, name, phone, password):
    page.goto(BASE + "/register")
    page.get_by_label("Nama Lengkap").fill(name)
    page.get_by_label("Nomor HP").fill(phone)
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_label("Ulangi Password").fill(password)
    page.get_by_label(re.compile("^Saya menyetujui")).check()
    page.get_by_role("button", name="Daftar").click()
    page.wait_for_url(BASE + "/akun")


def photo(page, label):
    """JPEG 800×600 yang digambar di kanvas browser."""
    data = page.evaluate("""label => {
        const c = document.createElement('canvas'); c.width = 800; c.height = 600;
        const g = c.getContext('2d'); g.fillStyle = '#4a7a5c'; g.fillRect(0, 0, 800, 600);
        g.fillStyle = '#fff'; g.font = '48px sans-serif'; g.fillText(label, 40, 300);
        return c.toDataURL('image/jpeg', 0.9).split(',')[1];
    }""", label)
    return {"name": f"{label}.jpg", "mimeType": "image/jpeg", "buffer": base64.b64decode(data)}


with sync_playwright() as p:
    browser = p.chromium.launch()
    errors = []

    def new_page():
        page = browser.new_context(viewport={"width": 1280, "height": 900}).new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: "Content Security Policy" in m.text and errors.append("CSP: " + m.text))
        page.on("dialog", lambda d: d.accept())
        return page

    owner, admin, other = new_page(), new_page(), new_page()
    owner_phone, owner_password = "0813" + suffix + "11", "password-pemilik-" + suffix

    # Pemilik mendaftar dan mengajukan diri.
    register(owner, "Pemilik Uji", owner_phone, owner_password)
    owner.get_by_role("link", name="Daftar sebagai pemilik kos").click()
    owner.get_by_label("Keterangan untuk admin (opsional)").fill("Punya satu kos putri")
    owner.get_by_role("button", name="Ajukan sebagai Pemilik").click()
    expect(owner.get_by_text("Pengajuan sedang diperiksa.")).to_be_visible()

    # Admin menyetujui pemilik.
    login(admin, SA_PHONE, SA_PASSWORD)
    admin.get_by_role("link", name="Panel Admin").click()
    admin.get_by_role("tab", name="Pengajuan Pemilik").click()
    item = admin.locator("li").filter(has_text=owner_phone.replace("0", "+62", 1))
    item.get_by_role("button", name="Setujui").click()
    expect(admin.get_by_role("status").filter(has_text="Pemilik disetujui.")).to_be_visible()

    # Pemilik membuat draf, tipe kamar, foto, lalu mengirim.
    owner.goto(BASE + "/pemilik")
    owner.get_by_role("link", name="Tambah Kos").first.click()
    owner.wait_for_url(BASE + "/pemilik/kos/baru")
    owner.get_by_label("Nama kos", exact=True).fill(kos_name)
    owner.get_by_label("Kawasan").select_option("rukoh")
    owner.get_by_label("Tipe kos").select_option("putri")
    owner.get_by_label("Alamat lengkap (tidak ditampilkan ke publik)").fill("Jl. Uji Rahasia No. 1, Rukoh")
    owner.get_by_label("Deskripsi").fill("Kos uji otomatis.")
    owner.get_by_role("checkbox", name="Dapur Bersama").check()
    owner.get_by_role("button", name="Buat Draf").click()
    expect(owner.get_by_role("alert").filter(has_text="Pilih titik lokasi di peta.")).to_be_visible()
    owner.get_by_label("Peta untuk memilih titik kos").click(position={"x": 400, "y": 160})
    expect(owner.get_by_role("status").filter(has_text="Titik:")).to_be_visible()
    owner.get_by_role("button", name="Buat Draf").click()
    owner.wait_for_url(re.compile(r"/pemilik/kos/\d+$"))
    kos_path = owner.url.replace(BASE, "")

    owner.get_by_label("Harga per bulan (Rp)").fill("900000")
    owner.get_by_label("Kamar tersedia").first.fill("3")
    owner.get_by_role("button", name="Simpan Tipe Kamar").click()
    expect(owner.get_by_text(re.compile(r"Rp.?900\.000/bulan"))).to_be_visible()
    expect(owner.get_by_text("Belum bisa dikirim: Unggah minimal 4 foto.")).to_be_visible()

    # Tipe kamar kedua (PRD F-11).
    owner.get_by_role("button", name="Tambah Tipe Kamar").click()
    owner.get_by_label("Nama tipe").fill("VIP")
    owner.get_by_label("Harga per bulan (Rp)").fill("1500000")
    owner.get_by_role("checkbox", name="AC").check()
    owner.get_by_role("button", name="Simpan Tipe Kamar").click()
    expect(owner.get_by_text(re.compile(r"Rp.?1\.500\.000/bulan"))).to_be_visible()

    # Editor tetap rapi di layar ponsel 360 px.
    owner.set_viewport_size({"width": 360, "height": 780})
    owner.reload()
    expect(owner.get_by_role("heading", name="2. Tipe Kamar, Harga & Stok")).to_be_visible()
    assert owner.evaluate("document.documentElement.scrollWidth <= innerWidth"), "editor melebar di 360 px"
    owner.set_viewport_size({"width": 1280, "height": 900})

    for count, (category, label) in enumerate([("front", "Depan bangunan"), ("room", "Kamar"), ("bathroom", "Kamar mandi"), ("shared", "Area bersama")], 1):
        owner.get_by_label("Berkas foto").set_input_files(photo(owner, label))
        owner.get_by_label("Jenis foto").select_option(category)
        owner.get_by_role("button", name="Unggah").click()
        expect(owner.locator("#foto li")).to_have_count(count)
    owner.get_by_role("button", name="Kirim untuk Diperiksa").click()
    expect(owner.get_by_text("Sedang diperiksa", exact=True)).to_be_visible()

    # Pengguna lain tidak bisa membuka kos ini (pencari: 403; pemilik lain: 404, diuji di API).
    register(other, "Orang Lain", "0813" + suffix + "22", "password-lain-" + suffix)
    other.goto(BASE + kos_path)
    expect(other.get_by_role("alert").filter(has_text=re.compile("tidak ditemukan|tidak memiliki akses"))).to_be_visible()
    expect(other.get_by_text("Jl. Uji Rahasia")).to_have_count(0)

    # Admin meminta perbaikan, pemilik mengirim ulang, admin menyetujui.
    admin.goto(BASE + "/admin")
    # Ringkasan menampilkan jumlah antrean di menu dan kos ini di antrean terlama.
    expect(admin.get_by_role("tab", name=re.compile("^Pemeriksaan Kos"))).to_contain_text(re.compile(r"\d"))
    admin.set_viewport_size({"width": 360, "height": 780})
    assert admin.evaluate("document.documentElement.scrollWidth <= innerWidth"), "ringkasan admin melebar di 360 px"
    admin.set_viewport_size({"width": 1280, "height": 900})
    admin.get_by_role("tab", name=re.compile("^Pemeriksaan Kos")).click()
    admin.get_by_role("link", name=kos_name, exact=True).click()
    admin.get_by_role("button", name="Minta Perbaikan").click()
    expect(admin.get_by_role("alert").filter(has_text="alasan")).to_be_visible()
    admin.get_by_label("Alasan (wajib untuk perbaikan, penangguhan, dan arsip)").fill("Foto depan kurang terang")
    admin.get_by_role("button", name="Minta Perbaikan").click()
    expect(admin.get_by_text("Perlu perbaikan", exact=True)).to_be_visible()

    owner.reload()
    expect(owner.get_by_text("Catatan admin: Foto depan kurang terang")).to_be_visible()
    owner.get_by_role("button", name="Kirim untuk Diperiksa").click()
    expect(owner.get_by_text("Sedang diperiksa", exact=True)).to_be_visible()

    admin.reload()
    admin.get_by_role("button", name="Setujui").click()
    expect(admin.get_by_text("Tayang", exact=True)).to_be_visible()

    # Kos tayang di pencarian; foto unggahan tampil lewat next/image.
    other.goto(f"{BASE}/listing-topmap-grid?keyword={suffix}")
    expect(other.get_by_role("status").filter(has_text="kos ditemukan")).to_have_text(re.compile(r"^1 kos ditemukan"))
    other.get_by_role("link", name=kos_name).first.click()
    other.wait_for_url(re.compile(r"/kos/kos-uji-pasokan"))
    hero = other.locator(".properties-thumbs img")
    expect(hero).to_be_visible()
    other.wait_for_function("img => img.complete && img.naturalWidth > 0", arg=hero.element_handle())
    expect(other.get_by_text("Jl. Uji Rahasia")).to_have_count(0)
    tabs = other.get_by_role("tablist", name="Pilih tipe kamar")
    expect(tabs.get_by_role("tab")).to_have_count(2)
    tabs.get_by_role("tab", name="VIP").click()
    expect(other.get_by_text(re.compile(r"Bulanan: Rp.?1\.500\.000"))).to_be_visible()

    # Pemilik memperbarui stok; admin menangguhkan, kos hilang dari pencarian.
    owner.goto(BASE + kos_path)
    owner.locator("input[name=available]").first.fill("1")
    owner.get_by_role("button", name=re.compile("^Simpan Stok")).first.click()
    expect(owner.get_by_role("status").filter(has_text="tersimpan")).to_be_visible()

    # Dasbor pemilik: stok diubah langsung dari daftar, seperti stok produk.
    owner.goto(BASE + "/pemilik")
    row = owner.locator("li.kk-item").filter(has_text=kos_name)
    expect(row.get_by_text("Tayang", exact=True)).to_be_visible()
    expect(row.get_by_label("Kamar tersedia Standar")).to_have_value("1")
    row.get_by_role("button", name="Tambah stok Standar").click()
    row.get_by_role("button", name="Simpan stok").click()
    expect(row.get_by_role("status").filter(has_text="Stok tersimpan.")).to_be_visible()
    expect(row.get_by_label("Kamar tersedia Standar")).to_have_value("2")
    owner.set_viewport_size({"width": 360, "height": 780})
    assert owner.evaluate("document.documentElement.scrollWidth <= innerWidth"), "dasbor pemilik melebar di 360 px"
    owner.set_viewport_size({"width": 1280, "height": 900})
    admin.goto(BASE + kos_path)
    admin.get_by_label("Alasan (wajib untuk perbaikan, penangguhan, dan arsip)").fill("Uji penangguhan otomatis")
    admin.get_by_role("button", name="Tangguhkan").click()
    expect(admin.get_by_text("Ditangguhkan", exact=True)).to_be_visible()
    other.goto(f"{BASE}/listing-topmap-grid?keyword={suffix}")
    expect(other.get_by_role("status").filter(has_text="kos ditemukan")).to_have_text(re.compile(r"^0 kos ditemukan"))

    # Data induk: alias bisa ditambah dan dihapus; kawasan yang dipakai kos tidak bisa dihapus.
    admin.goto(BASE + "/admin")
    admin.get_by_role("tab", name="Data Induk").click()
    alias_form = admin.locator("form").filter(has_text="Alias kawasan")
    alias_form.get_by_label("Kawasan").select_option("rukoh")
    alias_form.get_by_label("Alias").fill("Rukoh Uji " + suffix)
    alias_form.get_by_role("button", name="Tambah").click()
    expect(admin.get_by_role("status").filter(has_text="langsung berlaku")).to_be_visible()
    admin.get_by_role("button", name="Hapus alias Rukoh Uji " + suffix).click()
    expect(admin.get_by_role("status").filter(has_text="dihapus")).to_be_visible()
    admin.get_by_role("button", name="Hapus kawasan Rukoh").click()
    expect(admin.get_by_role("alert").filter(has_text="Masih dipakai")).to_be_visible()
    admin.set_viewport_size({"width": 360, "height": 780})
    assert admin.evaluate("document.documentElement.scrollWidth <= innerWidth"), "panel admin melebar di 360 px"
    admin.set_viewport_size({"width": 1280, "height": 900})

    # Riwayat mencatat tindakan admin.
    admin.goto(BASE + "/admin")
    admin.get_by_role("tab", name="Riwayat").click()
    for action in ["owner.approved", "property.request_revision", "property.approve", "property.suspend"]:
        expect(admin.get_by_text(action, exact=True).first).to_be_visible()

    assert not errors, errors
    print("e2e pasokan lulus", kos_name)
    browser.close()
