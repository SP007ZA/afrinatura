import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { db } from './index';
import { categories, productCategories, productImages, productVariants, products, users } from './schema';

async function main() {
  console.log('Seeding…');

  const [admin] = await db.insert(users).values({
    email: 'admin@afrinatura.co.za',
    name: 'SPM Admin',
    passwordHash: await bcrypt.hash('ChangeMe123!', 10),
    role: 'admin',
  }).onConflictDoNothing().returning();

  await db.insert(categories).values([
    { slug: 'womens-wellness', name: "Women's Wellness", sortOrder: 1 },
    { slug: 'mens-health', name: "Men's Health", sortOrder: 2 },
    { slug: 'general-health', name: 'General Health', sortOrder: 3 },
  ]).onConflictDoNothing();
  const cats = await db.select().from(categories);

  const seedProducts = [
    { name: 'FemBalance Herbal Tonic', cat: 'womens-wellness', short: 'Daily hormone-balancing herbal blend.', variants: [['250g', 24900], ['500g', 44900]] },
    { name: 'MoonCycle Capsules', cat: 'womens-wellness', short: 'Traditional herbs for cycle comfort.', variants: [['60 caps', 18900], ['120 caps', 32900]] },
    { name: 'Vitality Man Blend', cat: 'mens-health', short: 'Energy, stamina and prostate support.', variants: [['250g', 27900], ['500g', 49900]] },
    { name: 'Iron Root Tea', cat: 'general-health', short: 'Mineral-rich daily infusion.', variants: [['100g', 12900], ['200g', 21900]] },
  ];

  for (const p of seedProducts) {
    const cat = cats.find((c) => c.slug === p.cat)!;
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const [prod] = await db.insert(products).values({
      slug, name: p.name,
      shortDesc: p.short, longDesc: `${p.name} is a carefully blended herbal supplement made in South Africa.`,
      ingredientsMd: 'Moringa leaf, Rooibos, Sutherlandia, Turmeric.',
      directionsMd: 'Take 1–2 teaspoons daily in warm water.',
      warningsMd: 'Consult your healthcare provider before use if pregnant or on medication.',
      status: 'live', featured: true,
    }).onConflictDoNothing().returning();
    if (!prod) continue;
    await db.insert(productCategories).values({
      productId: prod.id,
      categoryId: cat.id,
    }).onConflictDoNothing();
    await db.insert(productImages).values([
      { productId: prod.id, url: `/placeholder-product.svg`, alt: p.name, sortOrder: 0 },
    ]);
    await db.insert(productVariants).values(
      p.variants.map(([name, priceCents], i) => ({
        productId: prod.id, name: name as string,
        priceCents: priceCents as number,
        stockQty: 50, sortOrder: i,
      }))
    );
  }

  console.log('Done. Admin:', admin?.email);
  process.exit(0);
}

main();