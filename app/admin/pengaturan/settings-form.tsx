'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { SiteModel } from '@/src/lib/site';
import { ConfirmCrudAlertDialog, FeedbackAlertDialog } from '../_components/crud-alert-dialog';
import type { ActionResult } from '../feedback';
import { saveSiteSettings } from './actions';

const fields = [
  ['name', 'Nama situs'],
  ['tagline', 'Tagline'],
  ['announcement', 'Pengumuman'],
  ['heroTitle', 'Judul hero'],
  ['heroHighlight', 'Sorotan judul hero'],
  ['heroEnding', 'Akhiran judul hero'],
  ['heroDescription', 'Deskripsi hero'],
  ['heroButton', 'Teks tombol hero'],
  ['authorNote', 'Catatan penulis'],
  ['featuredEmptyTitle', 'Judul featured kosong'],
  ['featuredEmptyDescription', 'Deskripsi featured kosong'],
  ['articlesHeading', 'Judul daftar artikel'],
  ['articlesEmptyTitle', 'Judul artikel kosong'],
  ['articlesEmptyDescription', 'Deskripsi artikel kosong'],
  ['aboutEyebrow', 'Label tentang'],
  ['aboutTitle', 'Judul tentang'],
  ['aboutHighlight', 'Sorotan judul tentang'],
  ['aboutDescription', 'Deskripsi tentang'],
  ['newsletterTitle', 'Judul newsletter'],
  ['newsletterDescription', 'Deskripsi newsletter'],
  ['copyright', 'Teks copyright'],
] as const;

type ContentKey = (typeof fields)[number][0];
type SettingsFormValues = Record<ContentKey, string> & {
  seo: {
    title: string;
    keywords: string;
    description: string;
    ogImage: string;
  };
};

const inputClass =
  'rounded-lg border border-[#e5e8e5] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#bd6849] disabled:opacity-60';

export function SettingsForm({ site }: { site: SiteModel }) {
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [pendingValues, setPendingValues] = useState<SettingsFormValues | null>(null);
  const [pending, setPending] = useState(false);

  const defaultContent = Object.fromEntries(
    fields.map(([key]) => [key, site[key]]),
  ) as Record<ContentKey, string>;

  const { register, handleSubmit } = useForm<SettingsFormValues>({
    defaultValues: {
      ...defaultContent,
      seo: {
        title: site.seo.title,
        keywords: site.seo.keywords.join(', '),
        description: site.seo.description,
        ogImage: site.seo.ogImage ?? '',
      },
    },
  });

  const onSubmit = handleSubmit((values) => {
    setPendingValues(values);
  });

  async function handleConfirmSave() {
    if (!pendingValues || pending) return;
    setPending(true);
    try {
      const formData = new FormData();
      for (const [key] of fields) {
        formData.set(key, pendingValues[key]);
      }
      formData.set('seo.title', pendingValues.seo.title);
      formData.set('seo.keywords', pendingValues.seo.keywords);
      formData.set('seo.description', pendingValues.seo.description);
      formData.set('seo.ogImage', pendingValues.seo.ogImage);

      const result = await saveSiteSettings(formData);
      setPendingValues(null);
      setNotice(result);
    } catch {
      setPendingValues(null);
      setNotice({
        success: false,
        message: 'Terjadi kendala saat menyimpan pengaturan situs. Silakan coba lagi.',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-5 py-8 sm:px-8 lg:px-10">
      <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">
        Preferensi situs
      </p>
      <h1 className="mt-2 font-serif text-3xl tracking-tight">Pengaturan</h1>
      <p className="mt-2 text-sm text-[#858b86]">
        Ubah identitas, konten halaman utama, dan metadata SEO situs.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-7">
        <fieldset
          disabled={pending}
          className="grid gap-5 rounded-xl border border-[#e8eaeb] bg-white p-5 sm:grid-cols-2 sm:p-6"
        >
          <legend className="px-2 text-sm font-semibold">Konten situs</legend>
          {fields.map(([key, label]) => (
            <label key={key} className="grid gap-2 text-xs font-medium text-[#555d57]">
              {label}
              <textarea
                {...register(key, { required: true, maxLength: 2000 })}
                required
                maxLength={2000}
                rows={key.toLowerCase().includes('description') ? 3 : 2}
                className={inputClass}
              />
            </label>
          ))}
        </fieldset>

        <fieldset
          disabled={pending}
          className="grid gap-5 rounded-xl border border-[#e8eaeb] bg-white p-5 sm:grid-cols-2 sm:p-6"
        >
          <legend className="px-2 text-sm font-semibold">SEO &amp; media sosial</legend>
          <label className="grid gap-2 text-xs font-medium text-[#555d57]">
            Judul SEO
            <input
              {...register('seo.title', { required: true, maxLength: 200 })}
              required
              maxLength={200}
              className={inputClass}
            />
          </label>
          <label className="grid gap-2 text-xs font-medium text-[#555d57]">
            Kata kunci (pisahkan dengan koma)
            <input {...register('seo.keywords')} className={inputClass} />
          </label>
          <label className="grid gap-2 text-xs font-medium text-[#555d57] sm:col-span-2">
            Deskripsi SEO
            <textarea
              {...register('seo.description', { required: true, maxLength: 500 })}
              required
              maxLength={500}
              rows={3}
              className={inputClass}
            />
          </label>
          <label className="grid gap-2 text-xs font-medium text-[#555d57] sm:col-span-2">
            URL gambar Open Graph
            <input
              {...register('seo.ogImage')}
              placeholder="/opengraph-image.png"
              className={inputClass}
            />
          </label>
        </fieldset>

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[#30342d] px-5 py-3 text-xs font-medium text-white transition hover:bg-[#bd6849] disabled:opacity-60"
        >
          {pending ? 'Menyimpan…' : 'Simpan pengaturan'}
        </button>
      </form>

      <ConfirmCrudAlertDialog
        open={pendingValues !== null}
        onOpenChange={(open) => {
          if (!open) setPendingValues(null);
        }}
        title="Simpan pengaturan situs?"
        description="Perubahan identitas, konten halaman utama, dan metadata SEO akan diterapkan ke situs publik."
        confirmLabel="Ya, simpan"
        pendingLabel="Menyimpan…"
        pending={pending}
        onConfirm={handleConfirmSave}
      />

      <FeedbackAlertDialog result={notice} onClose={() => setNotice(null)} />
    </section>
  );
}
