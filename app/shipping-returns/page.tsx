import { EditablePageCopy } from '@/components/editable-page-copy';
import { getShippingSettings } from '@/lib/queries/shipping';
import { SA_PROVINCES } from '@/lib/shipping';
import { rands } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function ShippingPage() {
  const settings = await getShippingSettings();

  return (
    <>
      <EditablePageCopy
        slug="shipping-returns"
        fallbackTitle="Shipping & returns"
        fallbackContent="We deliver throughout South Africa. Available shipping vendors and delivery rates are listed below. The final rate is confirmed at checkout based on your delivery province and order subtotal.\n\nFor damaged or incorrect items, contact info@afrinatura.co.za promptly with your order number and photographs."
      />
      <section className="mx-auto max-w-5xl px-5 pb-12 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-brand/10 bg-white shadow-sm">
          <div className="p-5 sm:p-6">
            <h2 className="font-serif text-2xl text-brand">Delivery rates by province</h2>
            <p className="mt-2 text-sm text-stone-600">
              Free shipping on orders of {rands(settings.freeShippingThresholdCents)} or more.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead className="bg-brand-dark text-white">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Shipping vendor</th>
                  {SA_PROVINCES.map((province) => (
                    <th scope="col" key={province} className="px-4 py-3 font-semibold">{province}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {settings.shippingVendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <th scope="row" className="whitespace-nowrap px-5 py-4 font-semibold text-stone-800">{vendor.name}</th>
                    {SA_PROVINCES.map((province) => (
                      <td key={province} className="whitespace-nowrap px-4 py-4 text-stone-600">
                        {rands(vendor.rates[province])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
