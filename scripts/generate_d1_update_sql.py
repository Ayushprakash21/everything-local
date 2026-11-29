import json

with open('scripts/data/products_inventory_updated.json', 'r', encoding='utf-8') as f:
    items = json.load(f)

lines = []
for it in items:
    pid = it['id']
    img = it['imageUrl'].replace("'", "''")
    lines.append(f"UPDATE Product SET imageUrl = '{img}' WHERE id = '{pid}';")

with open('scripts/update_d1_product_images.sql', 'w', encoding='utf-8') as out:
    out.write('\n'.join(lines))

print(f"Generated {len(lines)} UPDATE statements in scripts/update_d1_product_images.sql")
