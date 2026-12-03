import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { customerAddressSchema } from '@/lib/customer-profile';
import CheckoutForm from './checkout-form';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  let profile = null;

  if (email) {
    const [user] = await db.select({
      name: users.name,
      email: users.email,
      phone: users.phone,
      defaultShippingAddress: users.defaultShippingAddress,
    }).from(users).where(eq(users.email, email)).limit(1);

    profile = {
      name: user?.name ?? session?.user?.name ?? null,
      email: user?.email ?? email,
      phone: user?.phone ?? null,
      address: customerAddressSchema.nullable().safeParse(user?.defaultShippingAddress ?? null).data ?? null,
    };
  }

  return <CheckoutForm profile={profile} />;
}
