import os
import shutil

mapping = {
    # Fruits and vegetables
    'client/public/product-images/fruits-vegetables/fresh-malwa-potatoes.webp': 'client/public/products/fruits-vegetables/fresh-malwa-potatoes.webp',
    'client/public/product-images/fruits-vegetables/red-hybrid-onions.webp': 'client/public/products/fruits-vegetables/fresh-red-hybrid-onions.webp',
    'client/public/product-images/fruits-vegetables/ripe-country-tomatoes.webp': 'client/public/products/fruits-vegetables/ripe-country-tomatoes.webp',
    'client/public/product-images/fruits-vegetables/shimla-apples.webp': 'client/public/products/fruits-vegetables/shimla-royal-apples.webp',
    'client/public/product-images/fruits-vegetables/fresh-bananas.webp': 'client/public/products/fruits-vegetables/fresh-robusta-bananas.webp',
    'client/public/product-images/fruits-vegetables/alphonso-mangoes.webp': 'client/public/products/fruits-vegetables/ratnagiri-alphonso-mangoes.webp',
    'client/public/product-images/fruits-vegetables/fresh-coriander.webp': 'client/public/products/fruits-vegetables/fresh-coriander-leaves-dhaniya.webp',
    'client/public/product-images/fruits-vegetables/fresh-ginger.webp': 'client/public/products/fruits-vegetables/fresh-ginger-adrak.webp',
    'client/public/product-images/fruits-vegetables/fresh-lemon.webp': 'client/public/products/fruits-vegetables/fresh-kagzi-lemons-nimbu.webp',
    'client/public/product-images/fruits-vegetables/green-chillies.webp': 'client/public/products/fruits-vegetables/spicy-green-chillies-hari-mirch.webp',

    # Dairy, bread, eggs
    'client/public/product-images/dairy-bakery/amul-butter.webp': 'client/public/products/dairy-bread-eggs/amul-pasteurised-butter-500g.webp',
    'client/public/product-images/dairy-bakery/amul-butter.webp': 'client/public/products/dairy-bread-eggs/amul-butter-100g.webp',
    'client/public/product-images/dairy-bakery/farm-eggs.webp': 'client/public/products/dairy-bread-eggs/fresh-farm-white-eggs-6-pack.webp',
    'client/public/product-images/dairy-bakery/fresh-paneer.webp': 'client/public/products/dairy-bread-eggs/fresh-malai-paneer-200g.webp',
    'client/public/product-images/dairy-bakery/fresh-whole-wheat-bread.webp': 'client/public/products/dairy-bread-eggs/harvest-gold-100-wheat-bread.webp',
    'client/public/product-images/dairy-bakery/sanchi-gold-milk.webp': 'client/public/products/dairy-bread-eggs/sanchi-gold-full-cream-milk-500ml.webp',

    # Groceries (Atta, Rice, Dal, Spices, Ghee)
    'client/public/product-images/groceries/aashirvaad-chakki-atta.webp': 'client/public/products/atta-rice-dal/aashirvaad-shudh-chakki-atta.webp',
    'client/public/product-images/groceries/sharbati-wheat-atta.webp': 'client/public/products/atta-rice-dal/mp-sharbati-whole-wheat-atta.webp',
    'client/public/product-images/groceries/india-gate-basmati-rice.webp': 'client/public/products/atta-rice-dal/india-gate-classic-basmati-rice.webp',
    'client/public/product-images/groceries/toor-dal.webp': 'client/public/products/atta-rice-dal/unpolished-toor-arhar-dal.webp',
    'client/public/product-images/groceries/moong-dal.webp': 'client/public/products/atta-rice-dal/unpolished-moong-dal-yellow.webp',
    'client/public/product-images/groceries/chana-dal.webp': 'client/public/products/atta-rice-dal/chana-dal-premium.webp',
    'client/public/product-images/groceries/masoor-dal.webp': 'client/public/products/atta-rice-dal/masoor-dal-red-split.webp',
    'client/public/product-images/groceries/besan.webp': 'client/public/products/atta-rice-dal/shudh-chana-besan-gram-flour.webp',
    'client/public/product-images/groceries/sooji-rava.webp': 'client/public/products/atta-rice-dal/premium-sooji-rava.webp',
    'client/public/product-images/groceries/kabuli-chana.webp': 'client/public/products/atta-rice-dal/kabuli-chana-white-chickpeas.webp',
    'client/public/product-images/groceries/rajma.webp': 'client/public/products/atta-rice-dal/kashmiri-red-rajma.webp',
    'client/public/product-images/groceries/cow-ghee.webp': 'client/public/products/masala-oil-more/amul-pure-ghee-tin-1l.webp',
    'client/public/product-images/groceries/mustard-oil.webp': 'client/public/products/masala-oil-more/fortune-kachi-ghani-mustard-oil-1l.webp',
    'client/public/product-images/groceries/tata-salt.webp': 'client/public/products/masala-oil-more/tata-salt-iodized-vacuum-evaporated.webp',
    'client/public/product-images/groceries/turmeric-powder.webp': 'client/public/products/masala-oil-more/everest-turmeric-powder-haldi.webp',
    'client/public/product-images/groceries/red-chilli-powder.webp': 'client/public/products/masala-oil-more/everest-tikhalal-chilli-powder.webp',
    'client/public/product-images/groceries/cumin-seeds.webp': 'client/public/products/masala-oil-more/catch-jeera-whole-cumin-seeds.webp',
    'client/public/product-images/groceries/tata-tea.webp': 'client/public/products/tea-coffee-milk-drinks/tata-tea-premium-desh-ki-chai.webp',
    'client/public/product-images/groceries/refined-white-sugar.webp': 'client/public/products/masala-oil-more/madhur-pure-hygienic-sugar.webp',
    'client/public/product-images/groceries/indori-poha.webp': 'client/public/products/breakfast-instant-food/indori-thick-poha-flattened-rice.webp',

    # Pharma
    'client/public/product-images/pharmacy/dolo-650.webp': 'client/public/products/pharma-wellness/dolo-650-paracetamol-tablets.webp',
    'client/public/product-images/pharmacy/volini-gel.webp': 'client/public/products/pharma-wellness/volini-pain-relief-gel.webp',
    'client/public/product-images/pharmacy/digene-gel.webp': 'client/public/products/pharma-wellness/digene-acidity-gas-relief-gel.webp',
    'client/public/product-images/pharmacy/dettol-antiseptic.webp': 'client/public/products/pharma-wellness/dettol-antiseptic-liquid.webp',
    'client/public/product-images/pharmacy/hansaplast-strips.webp': 'client/public/products/pharma-wellness/hansaplast-medicated-washproof-bandages.webp',
    'client/public/product-images/pharmacy/pantocid-40.webp': 'client/public/products/pharma-wellness/pantocid-40-strip.webp',
    'client/public/product-images/pharmacy/telma-40.webp': 'client/public/products/pharma-wellness/telma-40-tablet-strip.webp',
    'client/public/product-images/pharmacy/omron-bp.webp': 'client/public/products/pharma-wellness/omron-automatic-blood-pressure-monitor.webp',
    'client/public/product-images/pharmacy/accu-chek.webp': 'client/public/products/pharma-wellness/accu-chek-active-glucometer-kit.webp',
    'client/public/product-images/pharmacy/augmentin-625.webp': 'client/public/products/pharma-wellness/augmentin-625-duo-tablets.webp',
    'client/public/product-images/pharmacy/azithral-500.webp': 'client/public/products/pharma-wellness/azithral-500-tablets.webp',
    'client/public/product-images/pharmacy/cefix-200.webp': 'client/public/products/pharma-wellness/cefix-200-tablets.webp',

    # Snacks
    'client/public/product-images/snacks-beverages/indori-sev.webp': 'client/public/products/snacks-munchies/indori-ujjani-sev-namkeen.webp',
}

copied = 0
for src, dst in mapping.items():
    if os.path.exists(src):
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
        copied += 1
        print(f'Copied {src} -> {dst} ({os.path.getsize(dst)} bytes)')
    else:
        print(f'Missing src: {src}')

print(f'\nTotal photographic replacements copied: {copied}')
