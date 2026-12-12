import Image from 'next/image';
export default async function AboutPage() {
  return (
    <main className="bg-white">
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6 md:py-16">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_320px]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">About us</p>
            <h1 className="mt-3 font-serif text-4xl text-brand sm:text-5xl">Rooted in Wellness. Inspired by Nature.</h1>
          </div>
          <Image src="/images/afrinatura-logo.png" alt="AfriNatura — Rooted in Wellness. Inspired by Nature." width={700} height={231} className="mx-auto h-auto w-full max-w-xs object-contain" priority />
        </div>

        <div className="mt-10 space-y-10 text-stone-700">
          <section>
            <h2 className="font-serif text-2xl text-brand">AfriNatura</h2>
            <p className="mt-3 max-w-4xl text-lg leading-8">
              At AfriNatura, we believe that better living begins with better choices. We are a premium natural wellness brand dedicated to bringing people closer to nature through quality products, thoughtfully selected ingredients and innovative wellness solutions.
            </p>
            <p className="mt-3 max-w-4xl text-lg leading-8">
              Our goal is to make natural wellness accessible, enjoyable and relevant to everyday life.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-brand">Our products</h2>
            <p className="mt-3">We offer a growing range of premium natural products, including:</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                'Herbal Teas & Specialty Coffees',
                'Herbal Capsules & Natural Supplements',
                'Natural Skincare & Personal Care',
                'Herbs, Spices, Seeds & Organic Oils',
                'Natural Foods & Wellness Essentials',
              ].map((item) => <li key={item} className="rounded-xl border border-brand/10 bg-white px-4 py-3">{item}</li>)}
            </ul>
            <p className="mt-3">Every product reflects our commitment to quality, thoughtful selection and purposeful living.</p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-brand">The AfriNatura premium experience</h2>
            <p className="mt-3 leading-7">
              Beyond products, AfriNatura is committed to delivering an exceptional customer experience through quality-focused product selection, convenient online shopping, reliable customer service and innovative wellness solutions.
            </p>
            <p className="mt-3 leading-7">
              We also provide business solutions, including bulk orders, wholesale supply, private-label services and product development, supporting retailers, distributors and entrepreneurs looking to build and grow within the natural wellness industry.
            </p>
          </section>

          <div className="grid gap-8 md:grid-cols-2">
            <section>
              <h2 className="font-serif text-2xl text-brand">Our vision</h2>
              <p className="mt-3 leading-7">To become a globally recognised and trusted natural wellness brand, inspiring healthier lifestyles through premium products, innovation and meaningful partnerships.</p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-brand">Our mission</h2>
              <p className="mt-3 leading-7">To make quality natural wellness products accessible while empowering individuals, families and businesses with solutions that encourage better lifestyle choices and meaningful growth.</p>
            </section>
          </div>

          <section>
            <h2 className="font-serif text-2xl text-brand">Our values</h2>
            <p className="mt-3 leading-7"><strong>Quality. Nature. Innovation. Trust. Excellence. Growth.</strong> These principles guide everything we do, from product selection to customer relationships and business partnerships.</p>
          </section>

          <section className="border-t border-brand/10 pt-8">
            <h2 className="font-serif text-2xl text-brand">More than a brand. A way of living.</h2>
            <p className="mt-3 leading-7">We believe wellness begins with simple choices that make a difference over time. Whether it&apos;s a cup of herbal tea, a natural wellness product or a more conscious lifestyle choice, every step matters.</p>
            <p className="mt-5 font-serif text-xl text-brand">Welcome to AfriNatura. Discover Nature. Experience Wellness.</p>
            <p className="mt-2 font-semibold text-gold-dark">AfriNatura — Rooted in Wellness. Inspired by Nature.</p>
          </section>
        </div>
      </section>
    </main>
  );
}
