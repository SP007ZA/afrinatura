import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { eq, desc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import Link from 'next/link';
export const dynamic='force-dynamic';
export default async function AccountPage(){
 const session=await auth();if(!session?.user)redirect('/login?next=/account');
 const rows=await db.select().from(orders).where(eq(orders.email,session.user.email!)).orderBy(desc(orders.createdAt));
 return <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6"><h1 className="font-serif text-4xl text-brand">My account</h1><p className="mt-2 text-stone-600">{session.user.email}</p><h2 className="mt-8 font-serif text-2xl text-brand">Order history</h2><div className="mt-4 space-y-3">{rows.map(o=><Link key={o.id} href={`/account/orders/${o.id}`} className="flex items-center justify-between rounded-xl border border-brand/10 bg-white p-4"><span><strong>{o.orderNumber}</strong><span className="block text-sm text-stone-500">{o.createdAt.toLocaleDateString('en-ZA')}</span></span><span className="font-semibold">R{(o.totalCents/100).toFixed(2)}</span></Link>)}{!rows.length&&<p className="rounded-xl border border-dashed p-8 text-center text-stone-500">No orders yet.</p>}</div></div>
}
