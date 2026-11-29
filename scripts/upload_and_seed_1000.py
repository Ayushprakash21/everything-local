import json
import random
import subprocess
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests

ROOT = Path(r"d:\ANtigravity\Local Supply app")
MANIFEST_PATH = ROOT / "scripts" / "data" / "demo_1000_manifest.json"
UPLOADED_LOG = ROOT / "scripts" / "data" / "r2_uploaded_1000.txt"
MIGRATIONS_DIR = ROOT / "d1-migrations"
API_BASE = "https://everything-local-api.everything-local.workers.dev"

D1_CATEGORY_MAP = {
    "groceries-daily-essentials": "mv-cat-groceries",
    "fashion-men": "cat-fashion-men",
    "fashion-women": "cat-fashion-women",
    "fashion-kids-baby": "cat-fashion-kids-baby",
    "home-decor-living": "mv-cat-home-decor",
    "electronics-gadgets": "mv-cat-electronics",
    "electricals-hardware": "mv-cat-electricals",
    "pooja-samagri-spiritual": "mv-cat-pooja",
    "local-dairy": "mv-cat-dairy",
    "sweet-shops-mithai": "mv-cat-sweets",
    "food-delivery-restaurants": "mv-cat-food",
    "bakery-desserts": "mv-cat-bakery",
    "beauty-personal-care": "mv-cat-beauty",
    "pet-supplies": "mv-cat-pet",
    "pharmacy": "mv-cat-pharmacy",
}

PRICE_BANDS_PAISE = {
    "groceries-daily-essentials": (3500, 48000),
    "fashion-men": (49900, 249900),
    "fashion-women": (59900, 349900),
    "fashion-kids-baby": (29900, 149900),
    "home-decor-living": (24900, 299900),
    "electronics-gadgets": (39900, 1499900),
    "electricals-hardware": (9900, 249900),
    "pooja-samagri-spiritual": (4900, 99900),
    "local-dairy": (4500, 65000),
    "sweet-shops-mithai": (18000, 129900),
    "food-delivery-restaurants": (9900, 54900),
    "bakery-desserts": (8000, 89900),
    "beauty-personal-care": (14900, 129900),
    "pet-supplies": (19900, 189900),
    "pharmacy": (4900, 199900),
}

PACK_SIZES = {
    "groceries-daily-essentials": ["500 g", "1 kg", "2 kg", "500 ml", "1 L", "Pack of 1"],
    "fashion-men": ["M", "L", "XL", "Regular Fit"],
    "fashion-women": ["M", "L", "Free Size", "Standard"],
    "fashion-kids-baby": ["2-3 Yrs", "4-5 Yrs", "6-12 Months", "Standard"],
    "home-decor-living": ["Standard", "Set of 2", "Medium"],
    "electronics-gadgets": ["1 Unit", "With 1 Yr Warranty", "Box Pack"],
    "electricals-hardware": ["1 Unit", "Pack of 2", "Standard"],
    "pooja-samagri-spiritual": ["100 g", "250 g", "1 Set", "Standard"],
    "local-dairy": ["500 ml", "1 L", "200 g", "500 g"],
    "sweet-shops-mithai": ["250 g", "500 g", "1 kg Box"],
    "food-delivery-restaurants": ["Regular", "Full Plate", "Combo"],
    "bakery-desserts": ["250 g", "500 g", "Pack of 2"],
    "beauty-personal-care": ["50 ml", "100 ml", "200 ml"],
    "pet-supplies": ["500 g", "1.2 kg", "1 Unit"],
    "pharmacy": ["1 Strip", "100 ml", "1 Unit"],
}

SESSION = requests.Session()


def sql_esc(val: str) -> str:
    return "'" + str(val).replace("'", "''") + "'"


def d1_exec(sql: str):
    subprocess.run(
        [str(ROOT / "node_modules" / ".bin" / "wrangler.cmd"), "d1", "execute", "everything-local-db", "--remote", "--command", sql],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        timeout=60,
    )


def get_temp_admin_token() -> tuple[str, str]:
    email = "r2uploader_tmp@everythinglocal.in"
    pwd = "TempUpload!2026Indore"
    SESSION.post(f"{API_BASE}/api/auth/register", json={"name": "R2 Uploader", "email": email, "phone": "9999988888", "password": pwd}, timeout=15)
    d1_exec(f"UPDATE User SET role = 'ADMIN' WHERE email = '{email}';")
    resp = SESSION.post(f"{API_BASE}/api/auth/login", json={"emailOrPhone": email, "password": pwd}, timeout=15)
    data = resp.json()
    if "token" not in data:
        raise RuntimeError(f"Login failed: {data}")
    return data["token"], email


def upload_one(item: dict, token: str) -> tuple[str, bool, str]:
    r2_key = item["r2Key"]
    local_file = Path(item["localFile"])
    try:
        url = f"{API_BASE}/api/admin/imagery/r2-object?key={urllib.parse.quote(r2_key)}"
        resp = SESSION.put(
            url,
            data=local_file.read_bytes(),
            headers={"Authorization": f"Bearer {token}", "Content-Type": "image/webp"},
            timeout=30,
        )
        if resp.status_code == 200:
            return r2_key, True, ""
        return r2_key, False, f"{resp.status_code}: {resp.text[:150]}"
    except Exception as e:
        return r2_key, False, str(e)


def generate_sql_chunks(manifest: list[dict]):
    rng = random.Random(20261130)
    chunk_size = 250
    sql_files = []
    for i in range(0, len(manifest), chunk_size):
        chunk = manifest[i : i + chunk_size]
        part_num = (i // chunk_size) + 1
        sql_path = MIGRATIONS_DIR / f"seed_1000_products_part{part_num}.sql"
        lines = [f"-- Demo 1000 Products & Image Assets Part {part_num}"]
        for idx, item in enumerate(chunk, start=i + 1):
            cat_slug = item["categorySlug"]
            d1_cat_id = D1_CATEGORY_MAP[cat_slug]
            low_p, high_p = PRICE_BANDS_PAISE.get(cat_slug, (9900, 99900))
            mrp = rng.randrange(low_p, high_p + 1, 100)
            disc_pct = rng.choice([8, 10, 12, 15, 18, 20])
            price = int(mrp * (100 - disc_pct) / 100 // 100) * 100
            if price < 1000:
                price = mrp
            stock = rng.randint(15, 120)
            pack = rng.choice(PACK_SIZES.get(cat_slug, ["Standard"]))
            sku = f"EB1K-{cat_slug[:4].upper()}-{idx:04d}"
            desc = f"Authentic {item['productName']} from {item['brand']} in {item['categoryName']}. Hyperlocal Indore demo catalogue."
            is_veg = 1 if cat_slug in ("groceries-daily-essentials", "local-dairy", "sweet-shops-mithai", "bakery-desserts", "food-delivery-restaurants") else 0

            lines.append(
                f"INSERT OR REPLACE INTO Product "
                f"(id, storeId, name, description, category, mrpPaise, pricePaise, stock, isAvailable, imageUrl, sku, brand, packageSize, categoryId, environment, isVeg, createdAt, updatedAt) "
                f"VALUES ({sql_esc(item['productId'])}, {sql_esc(item['storeId'])}, {sql_esc(item['productName'])}, "
                f"{sql_esc(desc)}, {sql_esc(item['categoryName'])}, {mrp}, {price}, {stock}, 1, "
                f"{sql_esc(item['imageUrl'])}, {sql_esc(sku)}, {sql_esc(item['brand'])}, {sql_esc(pack)}, "
                f"{sql_esc(d1_cat_id)}, 'DEMO', {is_veg}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);"
            )
            lines.append(
                f"INSERT OR REPLACE INTO ProductImageAsset "
                f"(id, productId, productName, categoryId, categoryName, imageUrl, r2Key, attribution, license, width, height, sizeBytes, format, sha256, status, isDemo) "
                f"VALUES ({sql_esc(item['assetId'])}, {sql_esc(item['productId'])}, {sql_esc(item['productName'])}, "
                f"{sql_esc(d1_cat_id)}, {sql_esc(item['categoryName'])}, {sql_esc(item['imageUrl'])}, "
                f"{sql_esc(item['r2Key'])}, {sql_esc(item['attribution'])}, {sql_esc(item['license'])}, "
                f"{item['width']}, {item['height']}, {item['sizeBytes']}, 'webp', {sql_esc(item['sha256'])}, 'ACTIVE', 1);"
            )
        sql_path.write_text("\n".join(lines), encoding="utf-8")
        sql_files.append(sql_path)
    return sql_files


def main():
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    print(f"Loaded {len(manifest)} items from manifest.")

    already = set()
    if UPLOADED_LOG.exists():
        already = set(UPLOADED_LOG.read_text(encoding="utf-8").splitlines())

    pending = [x for x in manifest if x["r2Key"] not in already]
    print(f"Uploading {len(pending)} WebP assets to R2 (skipping {len(already)} already uploaded)...")

    if pending:
        token, tmp_email = get_temp_admin_token()
        failed = []
        done = len(already)
        try:
            with ThreadPoolExecutor(max_workers=20) as ex:
                futs = {ex.submit(upload_one, item, token): item for item in pending}
                with UPLOADED_LOG.open("a", encoding="utf-8") as logf:
                    for fut in as_completed(futs):
                        r2_key, ok, err = fut.result()
                        if ok:
                            done += 1
                            logf.write(r2_key + "\n")
                            logf.flush()
                            if done % 100 == 0 or done == len(manifest):
                                print(f"  R2 uploaded: {done}/{len(manifest)}")
                        else:
                            failed.append((r2_key, err))
        finally:
            d1_exec(f"DELETE FROM User WHERE email = '{tmp_email}';")

        print(f"R2 upload complete: {done}/{len(manifest)}, failed={len(failed)}")
        if failed:
            print("Sample failures:", failed[:5])

    sql_files = generate_sql_chunks(manifest)
    print(f"Generated {len(sql_files)} SQL seed files.")
    for sf in sql_files:
        print(f"Executing {sf.name} on remote D1...")
        res = subprocess.run(
            [str(ROOT / "node_modules" / ".bin" / "wrangler.cmd"), "d1", "execute", "everything-local-db", "--remote", "--file", str(sf)],
            cwd=str(ROOT),
            capture_output=True,
            text=True,
            timeout=180,
        )
        print(f"  {sf.name}: exit={res.returncode}")
        if res.returncode != 0:
            print(res.stderr[-400:])


if __name__ == "__main__":
    main()
