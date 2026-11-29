import os

bg_xml = """<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#0B1F3B"
        android:pathData="M0,0h108v108h-108z" />
</vector>
"""

adaptive_xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""

modules = ['customer', 'merchant', 'delivery-partner', 'wholesaler']

for m in modules:
    res = os.path.join('android-native', m, 'app', 'src', 'main', 'res')
    draw_dir = os.path.join(res, 'drawable')
    anydpi_dir = os.path.join(res, 'mipmap-anydpi-v26')
    
    os.makedirs(draw_dir, exist_ok=True)
    os.makedirs(anydpi_dir, exist_ok=True)
    
    with open(os.path.join(draw_dir, 'ic_launcher_background.xml'), 'w', encoding='utf-8') as f:
        f.write(bg_xml)
        
    if m == 'delivery-partner':
        with open(os.path.join(draw_dir, 'ic_launcher_delivery_background.xml'), 'w', encoding='utf-8') as f:
            f.write(bg_xml)
            
    for old_fg in ['ic_launcher_foreground.xml', 'ic_launcher_delivery_foreground.xml']:
        p = os.path.join(draw_dir, old_fg)
        if os.path.exists(p):
            os.remove(p)
            print(f'Removed old vector: {p}')
            
    with open(os.path.join(anydpi_dir, 'ic_launcher.xml'), 'w', encoding='utf-8') as f:
        f.write(adaptive_xml)
    with open(os.path.join(anydpi_dir, 'ic_launcher_round.xml'), 'w', encoding='utf-8') as f:
        f.write(adaptive_xml)
        
    print(f'[OK] Configured adaptive icon XMLs for {m}')
