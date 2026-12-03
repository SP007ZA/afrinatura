import { getTableColumns, getTableName } from 'drizzle-orm';
import type { AnyPgTable } from 'drizzle-orm/pg-core';
import {
  carts, cartItems, categories, enquiries, media, newsletterSubscribers, orderItems, orders,
  pages, productImages, productVariants, products, reviews, siteSettings, siteUiContent,
} from '@/lib/db/schema';

type TableConfig = {
  label: string;
  table: AnyPgTable;
  primaryKey: string;
};

const TABLES: Record<string, TableConfig> = {
  categories: { label: 'Categories', table: categories, primaryKey: 'id' },
  products: { label: 'Products', table: products, primaryKey: 'id' },
  product_variants: { label: 'Product variants', table: productVariants, primaryKey: 'id' },
  product_images: { label: 'Product images', table: productImages, primaryKey: 'id' },
  reviews: { label: 'Reviews', table: reviews, primaryKey: 'id' },
  carts: { label: 'Carts', table: carts, primaryKey: 'id' },
  cart_items: { label: 'Cart items', table: cartItems, primaryKey: 'id' },
  orders: { label: 'Orders', table: orders, primaryKey: 'id' },
  order_items: { label: 'Order items', table: orderItems, primaryKey: 'id' },
  enquiries: { label: 'Enquiries', table: enquiries, primaryKey: 'id' },
  newsletter_subscribers: { label: 'Newsletter subscribers', table: newsletterSubscribers, primaryKey: 'id' },
  pages: { label: 'Pages', table: pages, primaryKey: 'id' },
  site_settings: { label: 'Site settings', table: siteSettings, primaryKey: 'key' },
  site_ui_content: { label: 'Site UI content', table: siteUiContent, primaryKey: 'key' },
  media: { label: 'Media', table: media, primaryKey: 'id' },
};

const HIDDEN_COLUMN_NAMES = new Set(['token', 'password_hash', 'session_token', 'access_token', 'refresh_token', 'secret']);

export function getDatabaseTable(key: string) {
  return Object.prototype.hasOwnProperty.call(TABLES, key) ? TABLES[key] : undefined;
}

export function getDatabaseTables() {
  return Object.entries(TABLES).map(([key, config]) => ({ key, label: config.label }));
}

export function getDatabaseTableInfo(key: string) {
  const config = getDatabaseTable(key);
  if (!config) return undefined;
  const columns = Object.entries(getTableColumns(config.table)).map(([property, column]) => ({
    property,
    name: column.name,
    type: column.dataType,
    notNull: column.notNull,
    hasDefault: column.hasDefault,
    hidden: HIDDEN_COLUMN_NAMES.has(column.name),
  }));
  const primaryKeyColumn = columns.find((column) => column.property === config.primaryKey);
  if (!primaryKeyColumn) throw new Error(`Missing primary key ${config.primaryKey} for table ${key}`);
  return {
    key,
    label: config.label,
    name: getTableName(config.table),
    primaryKey: config.primaryKey,
    primaryKeyColumn: primaryKeyColumn.name,
    columns,
  };
}
