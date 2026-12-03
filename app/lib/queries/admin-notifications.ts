import { and, count, desc, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { enquiries, orders, products, reviews } from '@/lib/db/schema';
import { rands } from '@/lib/utils';

export type AdminNotification = {
  id: string;
  kind: 'order' | 'review' | 'enquiry';
  title: string;
  detail: string;
  createdAt: string;
  href: string;
};

export async function getAdminNotifications() {
  const [orderCount, reviewCount, enquiryCount, recentOrders, recentReviews, recentEnquiries] = await Promise.all([
    db.select({ value: count() }).from(orders).where(and(
      inArray(orders.status, ['pending', 'paid']),
      isNull(orders.archivedAt),
    )),
    db.select({ value: count() }).from(reviews).where(and(
      eq(reviews.status, 'pending'),
      isNull(reviews.archivedAt),
    )),
    db.select({ value: count() }).from(enquiries).where(and(
      eq(enquiries.status, 'new'),
      isNull(enquiries.archivedAt),
    )),
    db.select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      customerName: orders.customerName,
      totalCents: orders.totalCents,
      status: orders.status,
      createdAt: orders.createdAt,
    }).from(orders).where(and(
      inArray(orders.status, ['pending', 'paid']),
      isNull(orders.archivedAt),
    ))
      .orderBy(desc(orders.createdAt)).limit(5),
    db.select({
      id: reviews.id,
      author: reviews.author,
      title: reviews.title,
      productName: products.name,
      createdAt: reviews.createdAt,
    }).from(reviews).leftJoin(products, eq(reviews.productId, products.id))
      .where(and(eq(reviews.status, 'pending'), isNull(reviews.archivedAt)))
      .orderBy(desc(reviews.createdAt)).limit(5),
    db.select({
      id: enquiries.id,
      name: enquiries.name,
      subject: enquiries.subject,
      createdAt: enquiries.createdAt,
    }).from(enquiries).where(and(eq(enquiries.status, 'new'), isNull(enquiries.archivedAt)))
      .orderBy(desc(enquiries.createdAt)).limit(5),
  ]);

  const notifications: AdminNotification[] = [
    ...recentOrders.map((order) => ({
      id: order.id,
      kind: 'order' as const,
      title: `New order ${order.orderNumber}`,
      detail: `${order.customerName} · ${rands(order.totalCents)} · ${order.status}`,
      createdAt: order.createdAt.toISOString(),
      href: `/admin/orders/${order.id}`,
    })),
    ...recentReviews.map((review) => ({
      id: review.id,
      kind: 'review' as const,
      title: review.title || `Review for ${review.productName ?? 'a product'}`,
      detail: `From ${review.author}`,
      createdAt: review.createdAt.toISOString(),
      href: '/admin/reviews?status=pending',
    })),
    ...recentEnquiries.map((enquiry) => ({
      id: enquiry.id,
      kind: 'enquiry' as const,
      title: enquiry.subject || `Enquiry from ${enquiry.name}`,
      detail: `From ${enquiry.name}`,
      createdAt: enquiry.createdAt.toISOString(),
      href: '/admin/enquiries?status=new',
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);

  return {
    counts: {
      orders: orderCount[0]?.value ?? 0,
      reviews: reviewCount[0]?.value ?? 0,
      enquiries: enquiryCount[0]?.value ?? 0,
    },
    notifications,
  };
}
