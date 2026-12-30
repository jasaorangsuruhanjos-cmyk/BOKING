#!/usr/bin/env python3
"""Generate Meta's CSV feed from the live JOS service cards in index.html.

Regenerate after catalog pricing logic validation (2026-12-24).

The website's service cards and JOS_SERVICE_OPTIONS are the source of truth.
No customer, order, or payment data is read.
"""
from __future__ import annotations

import csv
import datetime as dt
import html
import io
import re
import unicodedata
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
HTML_FILE = ROOT / "index.html"
CSV_FILE = ROOT / "meta-catalog.csv"
SITE = "https://jasaorangsuruhan.my.id/"
BRAND = "JOS — Jasa Orang Suruhan"
ADMIN_RATE = 0.0


def decode(value: str) -> str:
    return html.unescape(value or "").strip()


def attr(attrs: str, name: str) -> str:
    match = re.search(r'\b' + re.escape(name) + r'="([^"]*)"', attrs, re.I)
    return decode(match.group(1)) if match else ""


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    value = re.sub(r"[^a-zA-Z0-9]+", "-", value.lower()).strip("-")
    return value or "service"


def rupiah(value: int) -> str:
    return "Rp" + f"{value:,}".replace(",", ".")


def first_rupiah(text: str) -> int | None:
    match = re.search(r"Rp\s*([0-9][0-9.\,]*)", text, re.I)
    if not match:
        return None
    digits = re.sub(r"[^0-9]", "", match.group(1))
    return int(digits) if digits else None


def parse_options(source: str) -> dict[str, list[str]]:
    match = re.search(r"const\s+JOS_SERVICE_OPTIONS\s*=\s*\{([\s\S]*?)\n\};", source)
    if not match:
        raise RuntimeError("JOS_SERVICE_OPTIONS tidak ditemukan di index.html")
    options: dict[str, list[str]] = {}
    for line in match.group(1).splitlines():
        entry = re.match(r"\s*'([^']+)'\s*:\s*\[(.*?)\]\s*,?\s*$", line)
        if not entry:
            continue
        name, raw = entry.groups()
        options[name] = [decode(x) for x in re.findall(r"'((?:\\.|[^'])*)'", raw)]
    return options


def moving_starting_price(today: dt.date) -> int:
    # Same date rule as josMovingOptions() in the live booking page.
    return 125_000 if today <= dt.date(2026, 12, 31) else 150_000


def extract_services(source: str) -> list[dict[str, str]]:
    today = dt.datetime.now(ZoneInfo("Asia/Jakarta")).date()
    options_by_service = parse_options(source)

    og_image = re.search(
        r'<meta\s+property="og:image"\s+content="([^"]+)"',
        source,
        re.I,
    )
    image_url = decode(og_image.group(1)) if og_image else SITE + "jos-icon-192.png"

    cards = re.findall(r'<article class="service"([^>]*)>([\s\S]*?)</article>', source)
    if not cards:
        raise RuntimeError("Tidak ada kartu layanan .service yang ditemukan")

    rows: list[dict[str, str]] = []
    seen: set[str] = set()

    for attrs, inner in cards:
        name = attr(attrs, "data-name")
        description = attr(attrs, "data-desc")
        detail = attr(attrs, "data-detail")
        if not name:
            continue

        service_options = options_by_service.get(name, [])
        dynamic_customer_price = False
        if name == "Pindahan & Angkut Barang":
            base_prices = [moving_starting_price(today), 170_000, 200_000, 200_000, 200_000]
            option_text = [
                f"Pindah kosan — Rp{moving_starting_price(today):,}".replace(",", "."),
                "Pindah rumah kecil — Rp170.000; sedang Rp200.000 per mitra (minimal 2); besar Rp200.000 per mitra (minimal 4)",
                "Pindahan kantor kecil Rp170.000; sedang Rp200.000 per mitra (minimal 2); besar Rp200.000 per mitra (minimal 4)",
            ]
        elif name == "Jasa Belanja":
            # Dynamic customer total: Rp50k service fee + delivery fare.
            # Delivery is Rp50k for the first 10 km, then Rp4k per started km.
            # The feed uses the real minimum payable total, not a fictitious fixed tariff.
            base_prices = [100_000]
            option_text = [
                "Jasa belanja Rp50.000 + ongkos antar Rp50.000 untuk 10 km pertama; "
                "selanjutnya Rp4.000 per km tambahan. Total dihitung dari rute toko ke tujuan."
            ]
            dynamic_customer_price = True
        else:
            option_text = service_options[:]
            base_prices = [p for p in (first_rupiah(x) for x in service_options) if p is not None]
            if not base_prices:
                # Split details so an incremental rate (e.g. later electrical points)
                # is not mistaken for the service's starting price.
                first_price = first_rupiah(detail)
                base_prices = [first_price] if first_price is not None else []

        if not base_prices:
            raise RuntimeError(f"Tarif awal tidak ditemukan untuk layanan: {name}")

        base = min(base_prices)
        customer_price = base
        unavailable = bool(re.search(r"belum dapat dipesan|sedang dalam proses pencarian mitra", description + " " + detail, re.I))
        availability = "out of stock" if unavailable else "in stock"

        # Preserve every configured choice in the description, but keep the feed readable.
        choices = " | ".join(option_text) if option_text else detail
        full_description = (
            f"{description} {choices} "
            f"Tarif pelanggan mulai {rupiah(customer_price)}/layanan "
            f"(Admin JOS 10% dipotong internal dari fee mitra, tidak ditambahkan ke tagihan pelanggan); harga akhir mengikuti pilihan, "
            f"jumlah mitra, volume, jarak, dan kondisi pekerjaan. "
            f"Area layanan JOS: Jabodetabek."
        )[:5000]

        item_id = "jos-" + slugify(name)
        if item_id in seen:
            raise RuntimeError(f"ID katalog ganda: {item_id}")
        seen.add(item_id)

        rows.append({
            "id": item_id,
            "title": name[:150],
            "description": full_description,
            "availability": availability,
            "condition": "new",
            "price": f"{customer_price} IDR",
            "link": SITE + "#services",
            "image_link": image_url,
            "brand": BRAND,
            "product_type": "Layanan Jasa",
        })

    return rows


def main() -> None:
    source = HTML_FILE.read_text(encoding="utf-8")
    rows = extract_services(source)
    output = io.StringIO(newline="")
    writer = csv.DictWriter(
        output,
        fieldnames=[
            "id", "title", "description", "availability", "condition",
            "price", "link", "image_link", "brand", "product_type",
        ],
        lineterminator="\n",
        quoting=csv.QUOTE_ALL,
    )
    writer.writeheader()
    writer.writerows(rows)
    CSV_FILE.write_text(output.getvalue(), encoding="utf-8")
    print(f"Feed Meta JOS dibuat: {len(rows)} layanan.")


if __name__ == "__main__":
    main()
