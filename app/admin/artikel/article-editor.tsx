'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { ActionResult } from '../feedback';
import { createArticle, updateArticle } from './actions';

type Article = { id: number; title: string; slug: string; excerpt: string | null; content: unknown; isFeatured: boolean; publishedAt: Date | null; coverAssetId: number | null };
type Asset = { id: number; objectKey: string; altText: string | null; mimeType: string };
type Category = { id: number; name: string };
type StagedImage = { token: string; file: File; previewUrl: string; role: 'inline' | 'cover'; width: number; height: number; altText: string };
const inputClass = 'mt-1.5 w-full rounded-lg border border-[#e5e7e4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#bd6849]';

const MediaImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      assetId: { default: null, parseHTML: (element) => Number(element.getAttribute('data-asset-id')) || null, renderHTML: (attrs) => attrs.assetId ? { 'data-asset-id': String(attrs.assetId) } : {} },
      pendingToken: { default: null, rendered: false },
    };
  },
});

export function ArticleEditor({ article, assets, cover, categories, selectedCategoryIds }: { article: Article | null; assets: Asset[]; cover: Asset | null; categories: Category[]; selectedCategoryIds: number[] }) {
  const router = useRouter();
  const coverInputRef = useRef<HTMLInputElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [coverToken, setCoverToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [coverAssetId] = useState(article?.coverAssetId?.toString() ?? '');
  const [coverPreviewUrl, setCoverPreviewUrl] = useState(cover ? `/api/media/${cover.objectKey.split('/').map(encodeURIComponent).join('/')}` : null);
  const [categoryIds, setCategoryIds] = useState(selectedCategoryIds);
  const [content, setContent] = useState(JSON.stringify(article?.content ?? { type: 'doc', content: [{ type: 'paragraph' }] }));
  const [pending, startTransition] = useTransition();
  const availableAssets = assets;
  const stagedRef = useRef(stagedImages);
  useEffect(() => { stagedRef.current = stagedImages; }, [stagedImages]);
  function updateContent(nextContent: string) {
    setContent(nextContent);
    const parsed = JSON.parse(nextContent) as { content?: Array<{ type?: string; attrs?: { pendingToken?: string }; content?: unknown[] }> };
    const currentTokens = new Set<string>();
    const collect = (node: { attrs?: { pendingToken?: string }; content?: unknown[] }) => {
      if (node.attrs?.pendingToken) currentTokens.add(node.attrs.pendingToken);
      node.content?.forEach((child) => { if (child && typeof child === 'object') collect(child as { attrs?: { pendingToken?: string }; content?: unknown[] }); });
    };
    parsed.content?.forEach((node) => collect(node));
    const removed = stagedRef.current.filter((image) => image.role === 'inline' && !currentTokens.has(image.token));
    removed.forEach((image) => URL.revokeObjectURL(image.previewUrl));
    setStagedImages((current) => current.filter((image) => image.role === 'cover' || currentTokens.has(image.token)));
  }
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, MediaImage.configure({ inline: false, allowBase64: false })],
    content: article?.content ?? { type: 'doc', content: [{ type: 'paragraph' }] },
    editorProps: { attributes: { class: 'prose prose-stone prose-img:my-4 prose-img:max-h-[420px] prose-img:rounded-lg min-h-72 max-w-none p-4 focus:outline-none' } },
    onUpdate: ({ editor: currentEditor }) => updateContent(JSON.stringify(currentEditor.getJSON())),
  });

  async function stageImage(file: File, type: 'cover' | 'inline') {
    setNotice(null);
    if (file.size > 8 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setNotice({ success: false, message: 'Gunakan gambar JPEG, PNG, WebP, atau GIF dengan ukuran maksimal 8 MB.' });
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    const image = new window.Image();
    try {
      const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => { image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight }); image.onerror = reject; image.src = previewUrl; });
      const staged: StagedImage = { token: crypto.randomUUID(), file, previewUrl, role: type, ...dimensions, altText: file.name.replace(/\.[^.]+$/, '') };
      if (type === 'cover') {
      setStagedImages((current) => {
          current.filter((item) => item.role === 'cover').forEach((item) => URL.revokeObjectURL(item.previewUrl));
        return [...current.filter((item) => item.role !== 'cover'), staged];
      });
        setCoverToken(staged.token);
        setCoverPreviewUrl(previewUrl);
      }
      else {
        setStagedImages((current) => [...current, staged]);
        const inserted = editor?.chain().focus().insertContent({ type: 'image', attrs: { src: previewUrl, alt: staged.altText, pendingToken: staged.token } }).run();
        if (!inserted) {
          setStagedImages((current) => current.filter((item) => item.token !== staged.token));
          URL.revokeObjectURL(previewUrl);
          throw new Error('Klik area isi artikel terlebih dahulu, lalu coba sisipkan gambar lagi.');
        }
      }
      if (type === 'inline') updateContent(JSON.stringify(editor?.getJSON() ?? { type: 'doc', content: [] }));
      setNotice({ success: true, message: type === 'inline' ? 'Preview gambar ditambahkan. Gambar masuk ke MinIO setelah artikel disimpan.' : 'Preview sampul siap. Gambar masuk ke MinIO setelah artikel disimpan.' });
    } catch (error) {
      URL.revokeObjectURL(previewUrl);
      setNotice({ success: false, message: error instanceof Error ? error.message : 'File gambar tidak dapat dibaca.' });
    }
  }

  return <form action={(formData) => startTransition(async () => {
    setSaving(true);
    setNotice(null);
    const staged = stagedImages;
    for (const image of staged) {
      formData.append('pendingImages', JSON.stringify({ token: image.token, role: image.role, width: image.width, height: image.height, altText: image.altText }));
      formData.append(`pendingFile:${image.token}`, image.file, image.file.name);
    }
    const result = article ? await updateArticle(formData) : await createArticle(formData);
    setNotice(result);
    setSaving(false);
    if (result.success) {
      for (const image of staged) URL.revokeObjectURL(image.previewUrl);
      router.push('/admin/artikel');
    }
  })} className="space-y-6">
    {notice && <Alert variant={notice.success ? 'success' : 'destructive'}><AlertTitle>{notice.success ? 'Berhasil' : 'Gagal'}</AlertTitle><AlertDescription>{notice.message}</AlertDescription></Alert>}
    {article && <input type="hidden" name="id" value={article.id} />}
    <input type="hidden" name="content" value={content} />
    <input type="hidden" name="assetIds" value={availableAssets.map((asset) => asset.id).join(',')} />
    <input type="hidden" name="coverAssetId" value={coverAssetId} />
    <input type="hidden" name="pendingCoverToken" value={coverToken} />
    <input type="hidden" name="categoryIds" value={categoryIds.join(',')} />
    <label className="block text-xs font-medium">Judul artikel *<input className={inputClass} name="title" required maxLength={200} defaultValue={article?.title ?? ''} /></label>
    <label className="block text-xs font-medium">Slug *<input className={inputClass} name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={180} defaultValue={article?.slug ?? ''} placeholder="judul-artikel" /></label>
    <label className="block text-xs font-medium">Ringkasan<textarea className={inputClass} name="excerpt" rows={2} maxLength={500} defaultValue={article?.excerpt ?? ''} /></label>
    <fieldset className="rounded-lg border border-[#e5e7e4] p-4"><legend className="px-1 text-xs font-medium">Kategori</legend>{categories.length ? <div className="flex flex-wrap gap-x-5 gap-y-3">{categories.map((category) => <label key={category.id} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={categoryIds.includes(category.id)} onChange={(event) => setCategoryIds((current) => event.target.checked ? [...new Set([...current, category.id])] : current.filter((id) => id !== category.id))} />{category.name}</label>)}</div> : <p className="text-xs text-[#929791]">Belum ada kategori. Anda dapat menambahkannya dari menu Kategori.</p>}</fieldset>
    <fieldset><legend className="mb-2 text-xs font-medium">Gambar sampul</legend>{coverPreviewUrl && <img data-cover-preview src={coverPreviewUrl} alt={cover?.altText ?? ''} className="mb-3 max-h-52 rounded-lg object-cover" />}<input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void stageImage(file, 'cover'); event.target.value = ''; }} /><button type="button" disabled={saving} onClick={() => coverInputRef.current?.click()} className="rounded-lg border border-[#e5e7e4] px-3 py-2 text-xs disabled:opacity-50">Pilih gambar sampul</button>{stagedImages.filter((item) => item.role === 'cover').map((item) => <p key={item.token} className="mt-1 text-[10px] text-[#929791]">{item.file.name} · belum disimpan</p>)}</fieldset>
    <section><div className="mb-2 flex flex-wrap gap-2"><button type="button" disabled={!editor} onClick={() => editor?.chain().focus().toggleBold().run()} className="rounded border px-2 py-1 text-xs">Tebal</button><button type="button" disabled={!editor} onClick={() => editor?.chain().focus().toggleItalic().run()} className="rounded border px-2 py-1 text-xs">Miring</button><input ref={inlineInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void stageImage(file, 'inline'); event.target.value = ''; }} /><button type="button" disabled={saving || !editor} onClick={() => inlineInputRef.current?.click()} className="rounded border px-2 py-1 text-xs disabled:opacity-50">Sisipkan gambar</button></div><div className="rounded-lg border border-[#e5e7e4] bg-white"><EditorContent editor={editor} /></div><p className="mt-2 text-[10px] text-[#929791]">Gambar isi tampil sebagai preview dan baru diunggah ke MinIO saat artikel disimpan.</p></section>
    <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isFeatured" defaultChecked={article?.isFeatured ?? false} /> Jadikan artikel unggulan</label>
    <div className="flex flex-wrap justify-end gap-3 border-t pt-4"><button type="submit" name="publish" value="" disabled={pending || saving} className="rounded-lg border px-4 py-2.5 text-xs disabled:opacity-50">{pending || saving ? 'Menyimpan…' : 'Simpan sebagai draft'}</button><button type="submit" name="publish" value="on" disabled={pending || saving} className="rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white disabled:opacity-50">{pending || saving ? 'Menyimpan…' : article?.publishedAt ? 'Simpan & terbitkan' : 'Terbitkan artikel'}</button></div>
  </form>;
}
