import { revalidatePath } from 'next/cache';

export function revalidateProductPages(slugs: string[] = []) {
  for (const path of ['/admin', '/admin/products', '/', '/shop']) {
    revalidatePath(path);
  }
  for (const slug of new Set(slugs)) {
    revalidatePath(`/product/${slug}`);
  }
}
