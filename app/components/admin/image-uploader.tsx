'use client';

import { useState } from 'react';
import { uploadImage } from '@/lib/client/upload';
import { Loader2, Upload, X } from 'lucide-react';
import { getProductImageSrc } from '@/lib/product-image';

type Props = {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  optimizeForBanner?: boolean;
};

export function ImageUploader({ value, onChange, label = 'Image', optimizeForBanner = false }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Max 5 MB');
      e.target.value = '';
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const url = await uploadImage(file, { optimizeForBanner });
      onChange(url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-ink mb-2">{label}</label>

      {value ? (
        <div className="relative h-40 w-40 overflow-hidden rounded-lg border border-brand/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={value} src={getProductImageSrc(value) ?? ''} alt="Uploaded" className="w-full h-full object-cover" />
        </div>
      ) : null}
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-brand/20 bg-white px-3 py-2 text-sm font-medium text-brand transition hover:border-brand hover:bg-surface">
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand" />
          ) : (
            <>
              <Upload className="h-4 w-4 text-brand/60" />
              <span>{value ? 'Replace image' : 'Upload image'}</span>
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            disabled={busy}
            className="hidden"
          />
      </label>
      {value && (
        <button type="button" onClick={() => onChange(null)} className="ml-2 inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50">
          <X className="h-4 w-4" /> Remove
        </button>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}