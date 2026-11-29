"""Uji ujung ke ujung katalog: web + kuala-kos-api dengan data demo.

Butuh web di BASE_URL (bawaan http://localhost:3000) yang terhubung ke API berisi seed demo.
"""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
SHOTS = Path("artifacts/e2e")
SHOTS.mkdir(parents=True, exist_ok=True)
rupiah = lambda text: int(re.sub(r"\D", "", text))

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: "Content Security Policy" in m.text and errors.append("CSP: " + m.text))
    count = page.get_by_role("status").filter(has_text="kos ditemukan")

    # Pencarian, filter dari URL lama, dan peta.
    page.goto(f"{BASE}/listing-topmap-grid")
    expect(count).to_have_text(re.compile(r"^12 kos ditemukan"))
    expect(page.locator(".card-house")).to_have_count(9)
    expect(page.locator(".leaflet-marker-icon").first).to_be_visible()
    page.screenshot(path=str(SHOTS / "cari.png"))
    page.locator(".section-properties").screenshot(path=str(SHOTS / "cari-daftar.png"))

    page.goto(f"{BASE}/listing-topmap-grid?kosType=Kos+Putri&sort=Harga+Terendah")
    expect(count).to_have_text(re.compile(r"^6 kos ditemukan"))
    prices = [rupiah(t) for t in page.locator(".card-house .price").all_inner_texts()]
    assert prices == sorted(prices), prices

    page.goto(f"{BASE}/listing-topmap-grid?page=2")
    expect(page.locator(".card-house")).to_have_count(3)
    page.goto(f"{BASE}/listing-topmap-grid?budget=Maks.+Rp500.000&minPrice=600000")
    expect(count).to_have_text(re.compile(r"^0 kos ditemukan"))
    page.goto(f"{BASE}/listing-topmap-grid?feature=room:AC&availableOnly=1")
    expect(count).to_have_text(re.compile(r"^\d+ kos ditemukan dengan 2 filter aktif"))

    # Geser peta lalu "Cari di area ini" menambah filter area.
    page.goto(f"{BASE}/listing-topmap-grid")
    expect(count).to_have_text(re.compile(r"^12 kos"))
    page.locator(".leaflet-control-zoom-in").click()
    page.get_by_role("button", name="Cari di area ini").click()
    expect(page.get_by_role("button", name="Hapus filter Area peta")).to_be_visible()
    assert "bbox=" in page.url, page.url

    # Detail lewat kartu, alamat kanonik, biaya yang belum diketahui.
    page.goto(f"{BASE}/listing-topmap-grid")
    page.locator(".card-house a.title").first.click()
    page.wait_for_url(re.compile(r"/kos/[a-z0-9-]+-\d+$"))
    expect(page.get_by_text("Rincian Biaya")).to_be_visible()
    expect(page.get_by_text("Belum diketahui").first).to_be_visible()
    expect(page.get_by_text("Tempat Terdekat")).to_be_visible()
    assert "| Kuala Kos" in page.title()
    page.screenshot(path=str(SHOTS / "detail.png"), full_page=True)
    page.set_viewport_size({"width": 390, "height": 844})
    page.screenshot(path=str(SHOTS / "detail-ponsel.png"), full_page=True)
    page.set_viewport_size({"width": 1280, "height": 900})

    for old in ["/kos/1", "/kos/judul-lama-1", "/property-details-2/1"]:
        page.goto(BASE + old)
        assert page.url.endswith("/kos/kos-putri-darussalam-1"), (old, page.url)
    assert page.goto(f"{BASE}/kos/999999").status == 404
    assert page.goto(f"{BASE}/kos/tanpa-id").status == 404

    # Beranda menampilkan kos dari API.
    page.goto(BASE)
    expect(page.locator(".card-house").first).to_be_visible()

    assert not errors, errors
    print("e2e katalog lulus")
    browser.close()
