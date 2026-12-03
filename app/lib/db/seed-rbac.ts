import 'dotenv/config';
import { eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { permissions, rolePermissions, roles, staffUserRoles, staffUsers, users } from '@/lib/db/schema';
import { PERMISSION_KEYS } from '@/lib/rbac';

const ROLE_DEFINITIONS = [
  { key: 'super_admin', name: 'Super Admin', description: 'Full access to the application, staff, roles, and database.' },
  { key: 'admin_manager', name: 'Admin Manager', description: 'Manage daily operations, staff, and business settings.' },
  { key: 'store_manager', name: 'Store Manager', description: 'Manage the catalogue, stock, orders, and promotions.' },
  { key: 'sales_manager', name: 'Sales Manager', description: 'Manage orders, customers, discounts, and sales reports.' },
  { key: 'order_processing', name: 'Order Processing', description: 'View and process customer orders.' },
  { key: 'inventory_manager', name: 'Inventory Manager', description: 'Manage stock and inventory records.' },
  { key: 'product_manager', name: 'Product Manager', description: 'Manage products, categories, pricing, and product media.' },
  { key: 'customer_support', name: 'Customer Support', description: 'Support customers, enquiries, and order issues.' },
  { key: 'finance_manager', name: 'Finance Manager', description: 'Review payment and refund information and reports.' },
  { key: 'marketing_manager', name: 'Marketing Manager', description: 'Manage promotions, coupons, campaigns, and banners.' },
  { key: 'content_manager', name: 'Content Manager', description: 'Manage storefront content, banners, and product descriptions.' },
  { key: 'auditor_viewer', name: 'Auditor / Viewer', description: 'Read-only access to permitted business information.' },
] as const;

const ROLE_GRANTS: Record<string, readonly string[]> = {
  super_admin: PERMISSION_KEYS,
  admin_manager: [
    'dashboard.read', 'products.create', 'products.read', 'products.update', 'products.delete', 'products.publish',
    'categories.create', 'categories.read', 'categories.update', 'categories.delete',
    'orders.read', 'orders.update', 'orders.approve', 'orders.cancel', 'orders.assign', 'orders.export',
    'customers.read', 'customers.update', 'customers.view_sensitive_data',
    'inventory.read', 'inventory.update', 'inventory.approve',
    'payments.read', 'refunds.read', 'reports.read', 'reports.export',
    'staff.create', 'staff.read', 'staff.update',
    'settings.read', 'settings.update', 'reviews.read', 'reviews.update', 'reviews.delete', 'reviews.approve',
    'enquiries.read', 'enquiries.update', 'enquiries.delete',
    'content.read', 'content.update', 'content.publish', 'media.create', 'media.read', 'media.update', 'media.delete',
  ],
  store_manager: [
    'dashboard.read', 'products.create', 'products.read', 'products.update', 'products.publish',
    'categories.read', 'categories.update', 'orders.read', 'orders.update', 'orders.approve',
    'inventory.read', 'inventory.update', 'inventory.approve', 'promotions.read', 'promotions.update',
  ],
  sales_manager: [
    'dashboard.read', 'orders.read', 'orders.update', 'orders.approve', 'orders.cancel', 'orders.assign', 'orders.export',
    'customers.create', 'customers.read', 'customers.update', 'customers.export', 'customers.view_sensitive_data',
    'coupons.create', 'coupons.read', 'coupons.update', 'coupons.publish',
    'promotions.create', 'promotions.read', 'promotions.update', 'promotions.publish', 'reports.read', 'reports.export',
  ],
  order_processing: ['dashboard.read', 'orders.read', 'orders.update', 'orders.assign', 'customers.read'],
  inventory_manager: ['dashboard.read', 'products.read', 'inventory.create', 'inventory.read', 'inventory.update', 'inventory.import', 'inventory.export', 'suppliers.read', 'suppliers.update'],
  product_manager: [
    'dashboard.read', 'products.create', 'products.read', 'products.update', 'products.delete', 'products.publish',
    'products.import', 'products.export', 'categories.create', 'categories.read', 'categories.update', 'categories.delete',
    'inventory.read', 'inventory.update', 'media.create', 'media.read', 'media.update', 'media.delete',
  ],
  customer_support: [
    'dashboard.read', 'orders.read', 'orders.update', 'customers.read', 'customers.update',
    'customers.view_sensitive_data', 'enquiries.read', 'enquiries.update', 'refunds.create',
  ],
  finance_manager: [
    'dashboard.read', 'orders.read', 'customers.read', 'payments.read', 'payments.approve',
    'refunds.create', 'refunds.read', 'refunds.approve', 'reports.read', 'reports.export',
  ],
  marketing_manager: [
    'dashboard.read', 'coupons.create', 'coupons.read', 'coupons.update', 'coupons.delete', 'coupons.publish',
    'promotions.create', 'promotions.read', 'promotions.update', 'promotions.delete', 'promotions.publish',
    'content.read', 'content.update', 'content.publish', 'media.read', 'reports.read', 'reports.export',
  ],
  content_manager: [
    'dashboard.read', 'products.read', 'products.update', 'content.read', 'content.update', 'content.publish',
    'media.create', 'media.read', 'media.update',
  ],
  auditor_viewer: [
    'dashboard.read', 'products.read', 'categories.read', 'orders.read', 'customers.read',
    'inventory.read', 'payments.read', 'refunds.read', 'reports.read', 'reviews.read', 'enquiries.read',
    'content.read', 'media.read', 'audit.read',
  ],
};

async function seedRbac() {
  const permissionRows = PERMISSION_KEYS.map((key) => {
    const [module, action] = key.split('.');
    return { key, module, action, description: `${action.replace(/_/g, ' ')} ${module}` };
  });
  await db.insert(permissions).values(permissionRows).onConflictDoNothing({ target: permissions.key });
  await db.insert(roles).values([...ROLE_DEFINITIONS]).onConflictDoNothing({ target: roles.key });
  await db.update(roles).set({ isSystem: true })
    .where(inArray(roles.key, ROLE_DEFINITIONS.map((role) => role.key)));

  const permissionRowsInDb = await db.select({ id: permissions.id, key: permissions.key }).from(permissions);
  const permissionIds = new Map(permissionRowsInDb.map((permission) => [permission.key, permission.id]));
  const roleRows = await db.select({ id: roles.id, key: roles.key }).from(roles);
  const roleIds = new Map(roleRows.map((role) => [role.key, role.id]));

  const mappings = Object.entries(ROLE_GRANTS).flatMap(([roleKey, grants]) => {
    const roleId = roleIds.get(roleKey);
    if (!roleId) throw new Error(`Missing seeded role: ${roleKey}`);
    return grants.map((permissionKey) => {
      const permissionId = permissionIds.get(permissionKey);
      if (!permissionId) throw new Error(`Missing seeded permission: ${permissionKey}`);
      return { roleId, permissionId };
    });
  });
  await db.insert(rolePermissions)
    .values(mappings)
    .onConflictDoNothing();

  const adminUsers = await db.select({ id: users.id }).from(users).where(eq(users.role, 'admin'));
  const adminManagerRole = roleIds.get('admin_manager');
  if (!adminManagerRole) throw new Error('Missing Admin Manager role');
  for (const adminUser of adminUsers) {
    await db.insert(staffUsers).values({
      userId: adminUser.id,
      status: 'active',
      approvedAt: new Date(),
    }).onConflictDoNothing({ target: staffUsers.userId });
    await db.insert(staffUserRoles).values({
      staffUserId: adminUser.id,
      roleId: adminManagerRole,
    }).onConflictDoNothing();
  }
  console.log(`Seeded ${ROLE_DEFINITIONS.length} staff roles and ${permissionRows.length} permissions.`);
}

void seedRbac().catch((error) => {
  console.error('Unable to seed role-based access control:', error);
  process.exitCode = 1;
});
