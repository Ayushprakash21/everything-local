import json, re

BAD_PATHS = {
    "/products/home-office/faber-castell-highlighters-set.webp",
    "/products/home-office/kangaro-no-10-stapler-with-pins.webp",
    "/products/home-office/mangaldeep-puja-agarbatti-pack.webp",
    "/products/home-office/milton-multipurpose-storage-basket.webp",
    "/products/home-office/scotch-brite-lint-roller.webp",
    "/products/home-office/syska-12w-led-bulb-b22.webp",
    "/products/home-office/duracell-ultra-alkaline-aa-batteries.webp",
    "/products/fruits-vegetables/spicy-green-chillies-hari-mirch.webp",
    "/products/cleaning-essentials/hit-anti-roach-gel-spray-combo.webp",
    "/products/cleaning-essentials/gala-no-dust-broom-jhadu.webp",
    "/products/cleaning-essentials/gala-rubber-kitchen-wiper.webp",
    "/products/cleaning-essentials/scotch-brite-cotton-floor-mop.webp",
    "/products/cleaning-essentials/vim-dishwash-gel-lemon-bottle.webp",
    "/products/pet-care/boltz-pet-ear-eye-cleansing-wipes.webp",
    "/products/pet-care/captain-zack-scent-sational-dog-shampoo.webp",
    "/products/pet-care/chip-chops-diced-chicken-dog-treats.webp",
    "/products/pet-care/choostix-pressed-rawhide-bones.webp",
    "/products/pet-care/drools-absolute-calcium-bone-jar.webp",
    "/products/pet-care/drools-focus-adult-super-premium.webp",
    "/products/pet-care/furminator-gentle-pet-deshedding-brush.webp",
    "/products/pet-care/gnawlers-calcium-milk-bone-chews.webp",
    "/products/pet-care/himalaya-digyton-digestive-drops.webp",
    "/products/pet-care/himalaya-erina-ep-anti-tick-dog-shampoo.webp",
    "/products/pet-care/petsworld-lavender-clumping-cat-litter.webp",
    "/products/pet-care/petvogue-stainless-steel-anti-skid-bowl.webp",
    "/products/pet-care/purepet-ocean-fish-adult-cat-food.webp",
    "/products/pet-care/rubber-squeaky-bone-dog-toy.webp",
    "/products/baby-care/cerelac-multigrain-fruits-stage-3.webp",
    "/products/baby-care/dexolac-stage-1-infant-milk-powder.webp",
    "/products/baby-care/himalaya-diaper-rash-cream.webp",
    "/products/baby-care/himalaya-gentle-baby-soap.webp",
    "/products/baby-care/huggies-wonder-pants-s.webp",
    "/products/baby-care/johnson-s-baby-no-more-tears-shampoo.webp",
    "/products/baby-care/johnson-s-babygentle-wipes.webp",
    "/products/baby-care/mamaearth-milky-soft-baby-face-cream.webp",
    "/products/baby-care/mamypoko-pants-extra-absorb-m.webp",
    "/products/baby-care/mee-mee-bpa-free-sippy-cup.webp",
    "/products/baby-care/nan-pro-2-follow-up-formula.webp",
    "/products/baby-care/pampers-active-baby-diapers-pants-l.webp",
    "/products/baby-care/pampers-active-baby-diapers-pants-m.webp",
    "/products/bakery-biscuits/belgian-dark-chocolate-brownie.webp",
    "/products/bakery-biscuits/blueberry-crumb-muffins-pack.webp",
    "/products/bakery-biscuits/britannia-bourbon-chocolate-cream.webp",
    "/products/bakery-biscuits/britannia-good-day-cashew-cookies.webp",
    "/products/bakery-biscuits/butter-croissants-fresh-baked.webp",
    "/products/bakery-biscuits/cadbury-oreo-chocolate-creme.webp",
    "/products/bakery-biscuits/classic-vanilla-tea-cake-sliced.webp",
    "/products/bakery-biscuits/fresh-chocolate-truffle-pastry.webp",
    "/products/bakery-biscuits/jeera-butter-khari-biscuits.webp",
    "/products/bakery-biscuits/parle-elaichi-rusk-family-pack.webp",
    "/products/bakery-biscuits/sunfeast-mom-s-magic-cashew-almond.webp",
    "/products/bakery-biscuits/unibic-choco-chip-cookies.webp",
    "/products/atta-rice-dal/chana-dal-premium.webp",
    "/products/atta-rice-dal/indori-thick-poha-flattened-rice.webp",
    "/products/atta-rice-dal/kabuli-chana-white-chickpeas.webp",
    "/products/atta-rice-dal/kashmiri-red-rajma.webp",
    "/products/atta-rice-dal/masoor-dal-red-split.webp",
    "/products/atta-rice-dal/premium-sooji-rava.webp",
    "/products/atta-rice-dal/shudh-chana-besan-gram-flour.webp",
    "/products/atta-rice-dal/unpolished-moong-dal-yellow.webp",
    "/products/atta-rice-dal/unpolished-toor-arhar-dal.webp",
    "/products/atta-rice-dal/mp-sharbati-whole-wheat-atta.webp",
    "/products/breakfast-instant-food/bambino-roasted-vermicelli-seviyan.webp",
    "/products/breakfast-instant-food/indori-thick-poha-flattened-rice.webp",
    "/products/breakfast-instant-food/mtr-masala-dosa-instant-mix.webp",
    "/products/breakfast-instant-food/mtr-rava-idli-breakfast-mix.webp",
    "/products/breakfast-instant-food/mtr-ready-to-eat-upma-cup.webp",
    "/products/chicken-meat-fish/cleaned-medium-prawns-jhinga.webp",
    "/products/chicken-meat-fish/country-desi-eggs-pack.webp",
    "/products/dairy-bread-eggs/amul-mozzarella-diced-cheese.webp",
    "/products/dairy-bread-eggs/fresh-farm-white-eggs-6-pack.webp",
    "/products/dairy-bread-eggs/harvest-gold-100-wheat-bread.webp",
    "/products/dairy-bread-eggs/sanchi-gold-full-cream-milk-50ml.webp",
    "/products/masala-oil-more/amul-cow-ghee-tin.webp",
    "/products/masala-oil-more/amul-pure-cow-desi-ghee.webp",
    "/products/masala-oil-more/amul-pure-ghee-tin-1l.webp",
    "/products/masala-oil-more/ananda-pure-desi-ghee.webp",
    "/products/masala-oil-more/catch-dhaniya-coriander-powder.webp",
    "/products/masala-oil-more/catch-jeera-whole-cumin-seeds.webp",
    "/products/masala-oil-more/catch-turmeric-powder.webp",
    "/products/masala-oil-more/catch-whole-cumin-seeds-jeera.webp",
    "/products/masala-oil-more/everest-haldi-turmeric-powder.webp",
    "/products/masala-oil-more/everest-tikhalal-chilli-powder.webp",
    "/products/masala-oil-more/everest-tikhalal-red-chilli-powder.webp",
    "/products/masala-oil-more/everest-turmeric-powder-haldi.webp",
    "/products/masala-oil-more/gowardhan-pure-cow-ghee.webp",
    "/products/masala-oil-more/hing-asafoetida-compounded.webp",
    "/products/masala-oil-more/mdh-deggi-mirch.webp",
    "/products/masala-oil-more/organic-brown-jaggery-desi-gud.webp",
    "/products/masala-oil-more/patanjali-pure-cow-ghee-jar.webp",
    "/products/masala-oil-more/saffola-gold-blended-cooking-oil.webp",
    "/products/masala-oil-more/whole-black-pepper-kali-mirch.webp",
    "/products/organic-healthy-living/24-mantra-organic-brown-basmati-rice.webp",
    "/products/organic-healthy-living/24-mantra-organic-moong-dal.webp",
    "/products/organic-healthy-living/dabur-100-pure-honey-squeeze.webp",
    "/products/organic-healthy-living/organic-india-wild-forest-honey.webp",
    "/products/organic-healthy-living/saffola-fittify-quinoa-masala.webp",
    "/products/organic-healthy-living/true-elements-raw-pumpkin-seeds.webp",
    "/products/organic-healthy-living/true-elements-roasted-chia-seeds.webp",
    "/products/organic-healthy-living/wood-pressed-cold-mustard-oil.webp",
    "/products/pharma-wellness/accu-chek-active-glucometer-kit.webp",
    "/products/pharma-wellness/accu-chek-active-glucose-strips.webp",
    "/products/pharma-wellness/amrutanjan-roll-on-headache-relief.webp",
    "/products/pharma-wellness/augmentin-625-duo-tablets.webp",
    "/products/pharma-wellness/azithral-500-tablets.webp",
    "/products/pharma-wellness/becosules-z-vitamin-b-complex.webp",
    "/products/pharma-wellness/betadine-10-povidone-iodine-ointment.webp",
    "/products/pharma-wellness/cefix-200-tablets.webp",
    "/products/pharma-wellness/dettol-antiseptic-liquid-250ml.webp",
    "/products/pharma-wellness/dettol-antiseptic-liquid.webp",
    "/products/pharma-wellness/digene-acidity-gas-relief-gel.webp",
    "/products/pharma-wellness/digene-antacid-gel-mint-flavour.webp",
    "/products/pharma-wellness/dolo-650-paracetamol-tablets.webp",
    "/products/pharma-wellness/dolo-650mg-fever-pain-relief-strip.webp",
    "/products/pharma-wellness/dr-trust-digital-thermometer.webp",
    "/products/pharma-wellness/eno-fruit-salt-lemon-sachets.webp",
    "/products/pharma-wellness/gelusil-mps-chewable-antacid-tablets.webp",
    "/products/pharma-wellness/hansaplast-medicated-washproof-bandages.webp",
    "/products/pharma-wellness/hansaplast-washproof-bandage-strips.webp",
    "/products/pharma-wellness/hansaplast-waterproof-bandages.webp",
    "/products/pharma-wellness/limcee-vitamin-c-chewable-500mg.webp",
    "/products/pharma-wellness/moov-strong-pain-relief-cream.webp",
    "/products/pharma-wellness/omron-automatic-blood-pressure-monitor.webp",
    "/products/pharma-wellness/omron-blood-pressure-monitor.webp",
    "/products/pharma-wellness/omron-hem-7120-automatic-bp-monitor.webp",
    "/products/pharma-wellness/pantocid-40-strip.webp",
    "/products/pharma-wellness/revital-h-daily-multivitamin.webp",
    "/products/pharma-wellness/telma-40-tablet-strip.webp",
    "/products/pharma-wellness/volini-pain-relief-gel.webp",
    "/products/pharma-wellness/volini-pain-relief-spray.webp",
    "/products/pharma-wellness/zandu-balm-ultra-power.webp",
    "/products/sauces-spreads/saffola-pure-forest-honey.webp",
    "/products/sauces-spreads/veeba-sweet-onion-sandwich-spread.webp",
    "/products/sauces-spreads/wingreens-farms-garlic-dip.webp",
    "/products/snacks-munchies/act-ii-classic-salted-instant-popcorn.webp",
    "/products/snacks-munchies/bingo-mad-angles-achaari-masti.webp",
    "/products/snacks-munchies/cornitos-sizzlin-jalapeno-combo.webp",
    "/products/snacks-munchies/farmley-peri-peri-roasted-makhana.webp",
    "/products/snacks-munchies/haldiram-s-moong-dal-salted.webp",
    "/products/snacks-munchies/happilo-premium-california-almonds.webp",
    "/products/snacks-munchies/indori-jeeravan-masala-roasted-peanuts.webp",
    "/products/snacks-munchies/indori-khatta-meetha-mixture.webp",
    "/products/snacks-munchies/lay-s-american-style-cream-onion.webp",
    "/products/snacks-munchies/too-yumm-multigrain-chips.webp",
    "/products/sweet-tooth/alpenliebe-juzt-jelly-strawberry.webp",
    "/products/sweet-tooth/amul-gold-choco-chips-tub.webp",
    "/products/sweet-tooth/amul-vanilla-magic-ice-cream-tub.webp",
    "/products/sweet-tooth/baskin-robbins-belgian-bliss-tub.webp",
    "/products/sweet-tooth/cadbury-celebrations-assorted-gift-box.webp",
    "/products/sweet-tooth/haldiram-s-rasgulla-tin-pack.webp",
    "/products/sweet-tooth/indori-kesar-malai-peda.webp",
    "/products/sweet-tooth/pulse-kachcha-aam-tangy-candy-jar.webp",
    "/products/tea-coffee-milk-drinks/amul-kool-cafe-cold-coffee.webp",
    "/products/tea-coffee-milk-drinks/amul-kool-kesar-flavoured-milk.webp",
    "/products/tea-coffee-milk-drinks/continental-xtra-instant-coffee.webp",
    "/products/tea-coffee-milk-drinks/girnar-detox-kahwa-green-tea.webp",
    "/products/tea-coffee-milk-drinks/lipton-honey-lemon-green-tea.webp",
    "/products/tea-coffee-milk-drinks/nescafe-chilled-latte-can.webp",
    "/products/tea-coffee-milk-drinks/nescafe-gold-blend-rich-coffee.webp",
    "/products/tea-coffee-milk-drinks/protinex-original-high-protein.webp",
    "/products/tea-coffee-milk-drinks/tata-tea-gold-rich-aromatic.webp",
    "/products/tea-coffee-milk-drinks/tata-tea-premium-desh-ki-chai.webp",
}

# 1. Clean productImages.ts
with open('client/src/data/productImages.ts', 'r', encoding='utf-8') as f:
    src = f.read()

removed = 0
new_lines = []
for line in src.splitlines():
    if any(bad in line for bad in BAD_PATHS):
        removed += 1
        continue
    new_lines.append(line)

new_src = '\n'.join(new_lines)
# Also prevent resolveProductImage from blindly returning bad currentUrl or guessing unverified paths
old_fn = """export function resolveProductImage(name?: string, currentUrl?: string | null, category?: string): string {
  if (!name) return currentUrl || "";
  const key = name.toLowerCase().trim();
  if (PRODUCT_IMAGE_LOOKUP[key]) {
    return PRODUCT_IMAGE_LOOKUP[key];
  }
  // If currentUrl is a duplicate category banner, prevent using it for an individual product
  if (currentUrl && currentUrl.startsWith("/category-images/")) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const catSlug = (category || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (catSlug) return `/products/${catSlug}/${slug}.webp`;
  }
  return currentUrl || "";
}"""

new_fn = """export function resolveProductImage(name?: string, currentUrl?: string | null, _category?: string): string {
  if (!name) return currentUrl || "";
  const key = name.toLowerCase().trim();
  if (PRODUCT_IMAGE_LOOKUP[key]) {
    return PRODUCT_IMAGE_LOOKUP[key];
  }
  if (currentUrl && currentUrl.startsWith("/category-images/")) {
    return "";
  }
  return currentUrl || "";
}"""

if old_fn in new_src:
    new_src = new_src.replace(old_fn, new_fn)

with open('client/src/data/productImages.ts', 'w', encoding='utf-8') as f:
    f.write(new_src + '\n')

print(f'Removed {removed} mismatched entries from productImages.ts')

# 2. Clean products_inventory_updated.json & generate D1 SQL
with open('scripts/data/products_inventory_updated.json', 'r', encoding='utf-8') as f:
    items = json.load(f)

sql_lines = []
cleared = 0
for it in items:
    if it.get('imageUrl') in BAD_PATHS:
        it['imageUrl'] = ''
        cleared += 1
        sql_lines.append(f"UPDATE Product SET imageUrl = '' WHERE id = '{it['id']}';")

with open('scripts/data/products_inventory_updated.json', 'w', encoding='utf-8') as f:
    json.dump(items, f, indent=2)

with open('scripts/clear_mismatched_product_images.sql', 'w', encoding='utf-8') as f:
    f.write('\n'.join(sql_lines))

print(f'Cleared {cleared} mismatched URLs in products_inventory_updated.json and wrote scripts/clear_mismatched_product_images.sql')
