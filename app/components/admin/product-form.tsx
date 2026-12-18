'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { productImageUrlSchema } from '@/lib/product-validation';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { ImageUploader } from '@/components/admin/image-uploader';


const variantSchema = z.object({
  name: z.string().min(1, 'Variant name required'),
  sku: z.string().optional(),
  priceRands: z.coerce.number().min(0.01, 'Price required'),
  compareAtRands: z.union([z.literal(''), z.coerce.number().positive()]).optional(),
  stockQty: z.coerce.number().int().min(0),
}).superRefine((variant, ctx) => {
  if (typeof variant.compareAtRands === 'number' && variant.compareAtRands <= variant.priceRands) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['compareAtRands'],
      message: 'Was price must be greater than current price',
    });
  }
});

const formSchema = z.object({
  name: z.string().min(2, 'Name required'),
  slug: z.string().min(2, 'Slug required').regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers, hyphens'),
  categoryIds: z.array(z.string().uuid()).default([]),
  shortDesc: z.string().optional(),
  longDesc: z.string().optional(),
  ingredientsMd: z.string().optional(),
  directionsMd: z.string().optional(),
  warningsMd: z.string().optional(),
  status: z.enum(['draft', 'live']),
  featured: z.boolean(),
  primaryImage: productImageUrlSchema,
  variants: z.array(variantSchema).min(1, 'Add at least one variant'),
});

type FormValues = z.infer<typeof formSchema>;

type Props = {
  categories: { id: string; name: string }[];
  initial?: Partial<FormValues> & { id?: string };
};

const categoryResponseSchema = z.object({
  categories: z.array(z.object({ id: z.string(), name: z.string() })),
});

export function ProductForm({ categories, initial }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryOptions, setCategoryOptions] = useState(categories);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [loadingCategories, setLoadingCategories] = useState(false);

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } =
    useForm<FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        name: initial?.name ?? '',
        slug: initial?.slug ?? '',
        categoryIds: initial?.categoryIds ?? [],
        shortDesc: initial?.shortDesc ?? '',
        longDesc: initial?.longDesc ?? '',
        ingredientsMd: initial?.ingredientsMd ?? '',
        directionsMd: initial?.directionsMd ?? '',
        warningsMd: initial?.warningsMd ?? '',
        status: initial?.status ?? 'draft',
        featured: initial?.featured ?? false,
        primaryImage: initial?.primaryImage ?? '',
        variants: initial?.variants?.length
          ? initial.variants
          : [{ name: '', sku: '', priceRands: 0, compareAtRands: '', stockQty: 0 }],
      },
    });

  const { fields, append, remove } = useFieldArray({ control, name: 'variants' });
  const name = watch('name');
  const nameInput = register('name');

  const refreshCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const response = await fetch('/api/admin/categories', { cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to refresh categories');
      const parsed = categoryResponseSchema.safeParse(await response.json());
      if (!parsed.success) throw new Error('The categories response was invalid');
      setCategoryOptions(parsed.data.categories);
      setCategoryError(null);
    } catch (e) {
      setCategoryError(e instanceof Error ? e.message : 'Unable to refresh categories');
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    void refreshCategories();
    window.addEventListener('focus', refreshCategories);
    return () => window.removeEventListener('focus', refreshCategories);
  }, [refreshCategories]);

  function handleNameBlur() {
    if (!watch('slug')) {
      setValue('slug', name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        name: values.name,
        slug: values.slug,
        categoryIds: Array.from(new Set(values.categoryIds ?? [])),
        shortDesc: values.shortDesc || null,
        longDesc: values.longDesc || null,
        ingredientsMd: values.ingredientsMd || null,
        directionsMd: values.directionsMd || null,
        warningsMd: values.warningsMd || null,
        status: values.status,
        featured: values.featured,
        images: [{ url: values.primaryImage, alt: values.name, sortOrder: 0 }],
        variants: values.variants.map((v, i) => ({
          name: v.name,
          sku: v.sku || null,
          priceCents: Math.round(v.priceRands * 100),
          compareAtCents: typeof v.compareAtRands === 'number' ? Math.round(v.compareAtRands * 100) : null,
          stockQty: v.stockQty,
          sortOrder: i,
        })),
      };

      const res = await fetch(
        isEdit ? `/api/admin/products/${initial!.id}` : '/api/admin/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Save failed');
      }
      router.push('/admin/products');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 max-w-4xl">
      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <section className="bg-white rounded-lg border border-brand/10 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Basics</h2>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Name</label>
          <input {...nameInput} onBlur={(event) => { nameInput.onBlur(event); handleNameBlur(); }}
            className="w-full rounded-md border border-brand/20 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gold/40" />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Slug (URL)</label>
          <input {...register('slug')}
            className="w-full rounded-md border border-brand/20 px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-gold/40" />
          {errors.slug && <p className="mt-1 text-xs text-red-600">{errors.slug.message}</p>}
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-sm font-medium text-ink">Categories</label>
            <button type="button" onClick={() => void refreshCategories()} disabled={loadingCategories}
              className="text-xs font-medium text-brand hover:underline disabled:opacity-50">
              {loadingCategories ? 'Refreshing…' : 'Refresh categories'}
            </button>
          </div>
          {categoryOptions.length === 0 ? (
            <p className="text-sm text-stone-500">No categories yet — add one from the Categories admin page first.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 rounded-md border border-brand/20 bg-white p-3 sm:grid-cols-3">
              {categoryOptions.map((c) => (
                <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" value={c.id} {...register('categoryIds')} />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
          )}
          <p className="mt-1 text-xs text-stone-500">
            Tick all that apply. A product with no categories is still visible in the &ldquo;All&rdquo; view.
          </p>
          {categoryError && (
            <p role="alert" className="mt-1 text-xs text-amber-700">{categoryError}. Showing the categories already loaded.</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Short description / special offer</label>
          <textarea {...register('shortDesc')} rows={2}
            placeholder="Brief product details or offer wording (e.g. Buy 2, get 1 free)"
            className="w-full rounded-md border border-brand/20 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Long description</label>
          <textarea {...register('longDesc')} rows={5}
            className="w-full rounded-md border border-brand/20 px-3 py-2" />
        </div>
      </section>

      <section className="bg-white rounded-lg border border-brand/10 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Primary image</h2>
        <Controller control={control} name="primaryImage"
          render={({ field }) => (
            <ImageUploader label="Product photo" value={field.value || null}
              onChange={(url) => field.onChange(url ?? '')} />
          )} />
        {errors.primaryImage && <p className="text-xs text-red-600">{errors.primaryImage.message}</p>}
      </section>

      <section className="bg-white rounded-lg border border-brand/10 p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Sizes & prices</h2>
            <p className="text-xs text-stone-500">Enter the special price as the current price and the regular price as the optional was price.</p>
          </div>
          <button type="button" onClick={() => append({ name: '', sku: '', priceRands: 0, compareAtRands: '', stockQty: 0 })}
            className="inline-flex items-center gap-1 text-sm text-brand hover:text-gold">
            <Plus className="w-4 h-4" /> Add variant
          </button>
        </div>
        <div className="space-y-3">
          {fields.map((field, i) => (
            <div key={field.id} className="grid grid-cols-12 items-start gap-2 rounded-lg border border-brand/10 p-3 sm:border-0 sm:p-0">
              <div className="col-span-12 sm:col-span-3">
                <input aria-label={`Variant ${i + 1} name`} {...register(`variants.${i}.name`)} placeholder="250g / 60 caps"
                  className="w-full rounded-md border border-brand/20 px-2 py-1.5 text-sm" />
                {errors.variants?.[i]?.name && <p className="mt-1 text-xs text-red-600">{errors.variants[i].name?.message}</p>}
              </div>
              <div className="col-span-12 sm:col-span-2">
                <input aria-label={`Variant ${i + 1} SKU`} {...register(`variants.${i}.sku`)} placeholder="SKU (optional)"
                  className="w-full rounded-md border border-brand/20 px-2 py-1.5 text-sm" />
              </div>
              <div className="col-span-6 sm:col-span-2">
                <input aria-label={`Variant ${i + 1} current price in rand`} {...register(`variants.${i}.priceRands`)} type="number" step="0.01" placeholder="Current (R)"
                  className="w-full rounded-md border border-brand/20 px-2 py-1.5 text-sm" />
                {errors.variants?.[i]?.priceRands && <p className="mt-1 text-xs text-red-600">{errors.variants[i].priceRands?.message}</p>}
              </div>
              <div className="col-span-6 sm:col-span-2">
                <input aria-label={`Variant ${i + 1} was price in rand`} {...register(`variants.${i}.compareAtRands`)} type="number" min="0.01" step="0.01" placeholder="Was (optional)"
                  className="w-full rounded-md border border-brand/20 px-2 py-1.5 text-sm" />
                {errors.variants?.[i]?.compareAtRands && <p className="mt-1 text-xs text-red-600">{errors.variants[i].compareAtRands?.message}</p>}
              </div>
              <div className="col-span-6 sm:col-span-2">
                <input aria-label={`Variant ${i + 1} stock quantity`} {...register(`variants.${i}.stockQty`)} type="number" placeholder="Stock"
                  className="w-full rounded-md border border-brand/20 px-2 py-1.5 text-sm" />
              </div>
              <div className="col-span-12 flex justify-end sm:col-span-1">
                <button type="button" onClick={() => remove(i)} disabled={fields.length === 1}
                  className="p-2 text-red-600 hover:bg-red-50 rounded disabled:opacity-30"
                  aria-label="Remove variant">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-lg border border-brand/10 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Supplement details</h2>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Ingredients</label>
          <textarea {...register('ingredientsMd')} rows={3}
            className="w-full rounded-md border border-brand/20 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Directions</label>
          <textarea {...register('directionsMd')} rows={3}
            className="w-full rounded-md border border-brand/20 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Warnings</label>
          <textarea {...register('warningsMd')} rows={3}
            className="w-full rounded-md border border-brand/20 px-3 py-2 text-sm" />
        </div>
      </section>

      <section className="bg-white rounded-lg border border-brand/10 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Publishing</h2>
        <div className="flex gap-6">
          <label className="flex items-center gap-2">
            <input type="radio" value="draft" {...register('status')} /><span>Draft</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" value="live" {...register('status')} /><span>Live</span>
          </label>
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <Link href="/admin/products"
          className="rounded-md border border-brand/20 px-4 py-2 text-sm font-medium hover:bg-surface">
          Cancel
        </Link>
        <button type="submit" disabled={submitting}
          className="inline-flex items-center gap-2 rounded-md bg-brand text-white px-4 py-2 text-sm font-medium hover:bg-brand-dark disabled:opacity-60">
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {isEdit ? 'Update product' : 'Create product'}
        </button>
      </div>
    </form>
  );
}