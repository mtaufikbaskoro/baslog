'use client';

import { useState } from 'react';
import type { SiteModel } from '@/src/lib/site';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { ActionResult } from '../feedback';
import { saveSiteSettings } from './actions';

const fields = [
  ['name', 'Nama situs'], ['tagline', 'Tagline'], ['announcement', 'Pengumuman'],
  ['heroTitle', 'Judul hero'], ['heroHighlight', 'Sorotan judul hero'], ['heroEnding', 'Akhiran judul hero'],
  ['heroDescription', 'Deskripsi hero'], ['heroButton', 'Teks tombol hero'], ['authorNote', 'Catatan penulis'],
  ['featuredEmptyTitle', 'Judul featured kosong'], ['featuredEmptyDescription', 'Deskripsi featured kosong'],
  ['articlesHeading', 'Judul daftar artikel'], ['articlesEmptyTitle', 'Judul artikel kosong'], ['articlesEmptyDescription', 'Deskripsi artikel kosong'],
  ['aboutEyebrow', 'Label tentang'], ['aboutTitle', 'Judul tentang'], ['aboutHighlight', 'Sorotan judul tentang'], ['aboutDescription', 'Deskripsi tentang'],
  ['newsletterTitle', 'Judul newsletter'], ['newsletterDescription', 'Deskripsi newsletter'], ['copyright', 'Teks copyright'],
] as const;
const inputClass = 'rounded-lg border border-[#e5e8e5] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#bd6849]';

export function SettingsForm({ site }: { site: SiteModel }) {
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);
  return <section className="mx-auto max-w-4xl px-5 py-8 sm:px-8 lg:px-10">
    <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">Preferensi situs</p>
    <h1 className="mt-2 font-serif text-3xl tracking-tight">Pengaturan</h1>
    <p className="mt-2 text-sm text-[#858b86]">Ubah identitas, konten halaman utama, dan metadata SEO situs.</p>
    {notice && <div className="mt-5"><Alert variant={notice.success ? 'success' : 'destructive'}><AlertTitle>{notice.success ? 'Berhasil' : 'Gagal'}</AlertTitle><AlertDescription>{notice.message}</AlertDescription></Alert></div>}
    <form action={async (data) => { setPending(true); setNotice(await saveSiteSettings(data)); setPending(false); }} className="mt-8 space-y-7">
      <fieldset className="grid gap-5 rounded-xl border border-[#e8eaeb] bg-white p-5 sm:grid-cols-2 sm:p-6"><legend className="px-2 text-sm font-semibold">Konten situs</legend>
        {fields.map(([key, label]) => <label key={key} className="grid gap-2 text-xs font-medium text-[#555d57]">{label}<textarea name={key} required maxLength={2000} rows={key.toLowerCase().includes('description') ? 3 : 2} defaultValue={site[key]} className={inputClass} /></label>)}
      </fieldset>
      <fieldset className="grid gap-5 rounded-xl border border-[#e8eaeb] bg-white p-5 sm:grid-cols-2 sm:p-6"><legend className="px-2 text-sm font-semibold">SEO &amp; media sosial</legend>
        <label className="grid gap-2 text-xs font-medium text-[#555d57]">Judul SEO<input name="seo.title" required maxLength={200} defaultValue={site.seo.title} className={inputClass} /></label>
        <label className="grid gap-2 text-xs font-medium text-[#555d57]">Kata kunci (pisahkan dengan koma)<input name="seo.keywords" defaultValue={site.seo.keywords.join(', ')} className={inputClass} /></label>
        <label className="grid gap-2 text-xs font-medium text-[#555d57] sm:col-span-2">Deskripsi SEO<textarea name="seo.description" required maxLength={500} rows={3} defaultValue={site.seo.description} className={inputClass} /></label>
        <label className="grid gap-2 text-xs font-medium text-[#555d57] sm:col-span-2">URL gambar Open Graph<input name="seo.ogImage" defaultValue={site.seo.ogImage ?? ''} placeholder="/opengraph-image.png" className={inputClass} /></label>
      </fieldset>
      <button disabled={pending} className="rounded-lg bg-[#30342d] px-5 py-3 text-xs font-medium text-white transition hover:bg-[#bd6849] disabled:opacity-60">{pending ? 'Menyimpan…' : 'Simpan pengaturan'}</button>
    </form>
  </section>;
}
