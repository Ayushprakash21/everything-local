import urllib.request
import urllib.parse
import re
import json

queries = ['polo mint', 'organic gulkand', 'sweet supari', 'silver cardamom', 'coconut charcoal']

for q in queries:
    try:
        url = f'https://www.bigbasket.com/product/all-products/?q={urllib.parse.quote(q)}'
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
        with urllib.request.urlopen(req, timeout=8) as r:
            html = r.read().decode('utf-8', errors='ignore')
            matches = list(dict.fromkeys(re.findall(r'https://www.bbassets.com/media/uploads/p/[l|m|s|xl]/[0-9]+_[0-9]+-[^\"\']+\.jpg', html)))
            print(f'Query "{q}": found {len(matches)}')
            for m in matches[:3]:
                print('  ', m)
    except Exception as e:
        print(f'Query "{q}": Error {e}')
