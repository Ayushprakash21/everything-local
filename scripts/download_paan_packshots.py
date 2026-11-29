import urllib.request
import io
import os
from PIL import Image

items = {
    'center-fresh-mint-chewing-gum.webp': 'https://www.bbassets.com/media/uploads/p/l/40159647_7-center-fresh-xtra-peppermint-flavour-chewing-gum-stick.jpg',
    'hajmola-regular-digestive-tablets.webp': 'https://www.bbassets.com/media/uploads/p/xl/263896_7-dabur-hajmola-regular-digestive-tablets.jpg',
    'happydent-white-xylitol-peppermint.webp': 'https://www.bbassets.com/media/uploads/p/l/40016429_13-happydent-white-xylitol-sugarfree-spearmint-flavour-chewing-gum-pocket-bottle.jpg',
    'polo-classic-mint-ring-pack.webp': 'https://www.bbassets.com/media/uploads/p/l/118555_20-nestle-polo-the-mint-with-the-hole.jpg',
    'organic-damask-rose-gulkand.webp': 'https://www.bbassets.com/media/uploads/p/l/40189353_3-kapiva-organic-gulkand-rich-in-calcium-and-antioxidants.jpg',
    'tic-tac-mint-orange-combo.webp': 'https://www.bbassets.com/media/uploads/p/l/40356818_1-tic-tac-mint-hard-candy.jpg',
    'kesar-elaichi-paan-chutney.webp': 'https://www.bbassets.com/media/uploads/p/l/40285098_1-swad-kesar-paan-chutney.jpg',
    'baba-sweet-supari-roasted.webp': 'https://www.bbassets.com/media/uploads/p/l/100009219_4-chandan-mouth-freshener-everyday-mukhwas-confectionery.jpg',
    'silver-coated-cardamom-seeds-kesar.webp': 'https://www.bbassets.com/media/uploads/p/l/40373954_2-rajnigandha-silver-pearls-saffron-blended-flavoured-cardamom-seeds-mouth-freshener.jpg',
    'herbal-tobacco-free-mint-shisha.webp': 'https://soex.com/wp-content/uploads/2023/08/Mint-1.png',
    'herbal-double-apple-hookah-flavour.webp': 'https://soex.com/wp-content/uploads/2023/08/Double-Apple-1.png'
}

dest_dir = r'client\public\products\paan-corner'

for filename, url in items.items():
    dest_path = os.path.join(dest_dir, filename)
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = resp.read()
            img = Image.open(io.BytesIO(data))
            if img.mode in ('RGBA', 'LA') or (img.mode == 'P' and 'transparency' in img.info):
                canvas = Image.new('RGB', (800, 800), (255, 255, 255))
                img = img.convert('RGBA')
                img.thumbnail((720, 720), Image.Resampling.LANCZOS)
                offset = ((800 - img.width) // 2, (800 - img.height) // 2)
                canvas.paste(img, offset, img)
                out_img = canvas
            else:
                img = img.convert('RGB')
                canvas = Image.new('RGB', (800, 800), (255, 255, 255))
                img.thumbnail((720, 720), Image.Resampling.LANCZOS)
                offset = ((800 - img.width) // 2, (800 - img.height) // 2)
                canvas.paste(img, offset)
                out_img = canvas
            
            out_img.save(dest_path, 'WEBP', quality=88)
            print(f'Successfully processed {filename}: {os.path.getsize(dest_path)} bytes')
    except Exception as e:
        print(f'Error processing {filename} from {url}: {e}')
