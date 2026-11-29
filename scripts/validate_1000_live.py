import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests

ROOT = Path(r"d:\ANtigravity\Local Supply app")
MANIFEST_PATH = ROOT / "scripts" / "data" / "demo_1000_manifest.json"
API_BASE = "https://everything-local-api.everything-local.workers.dev"


def check_url(url: str) -> tuple[str, int, str]:
    try:
        r = requests.head(url, timeout=15)
        return url, r.status_code, r.headers.get("content-type", "")
    except Exception as e:
        return url, 0, str(e)


def main():
    audit = requests.get(f"{API_BASE}/api/admin/imagery/audit", timeout=20).json()
    print("=== LIVE D1 AUDIT ===")
    print(json.dumps({
        "totalAssets": audit.get("totalAssets"),
        "uniqueAssets": audit.get("uniqueAssets"),
        "duplicateGroups": len(audit.get("duplicateGroups", [])),
        "brokenAssets": len(audit.get("brokenAssets", [])),
        "missingProducts": len(audit.get("missingProducts", [])),
        "totalStorageMB": round(audit.get("totalStorageBytes", 0) / (1024 * 1024), 2),
        "categoryTotals": audit.get("categoryTotals", []),
    }, indent=2))

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    # Verify 45 sample CDN URLs (3 per category across all 15 categories)
    by_cat = {}
    for m in manifest:
        by_cat.setdefault(m["categorySlug"], []).append(m["imageUrl"])
    samples = []
    for cat, urls in by_cat.items():
        samples.extend([urls[0], urls[len(urls) // 2], urls[-1]])

    ok_count = 0
    bad = []
    with ThreadPoolExecutor(max_workers=15) as ex:
        futs = [ex.submit(check_url, u) for u in samples]
        for fut in as_completed(futs):
            u, code, ctype = fut.result()
            if code == 200 and "webp" in ctype.lower():
                ok_count += 1
            else:
                bad.append((u, code, ctype))

    print(f"\n=== CDN SPOT CHECK (3 per category x 15 = {len(samples)}) ===")
    print(f"HTTP 200 image/webp: {ok_count}/{len(samples)}, failed={len(bad)}")
    if bad:
        print("Failures:", bad[:5])


if __name__ == "__main__":
    main()
