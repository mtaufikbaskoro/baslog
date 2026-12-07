'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import NextImage from 'next/image';
import { AlignCenter, AlignLeft, AlignRight, Bold, ImagePlus, Italic, Link2, List, ListOrdered, Maximize2, Trash2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { NodeSelection } from '@tiptap/pm/state';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { ActionResult } from '../feedback';
import { createArticle, updateArticle } from './actions';
import { compressImage } from '@/src/lib/compress-image';

type Article = { id: number; title: string; slug: string; excerpt: string | null; content: unknown; isFeatured: boolean; publishedAt: Date | null; coverAssetId: number | null };
type Asset = { id: number; objectKey: string; altText: string | null; mimeType: string };
type Category = { id: number; name: string };
type StagedImage = { token: string; file: File; previewUrl: string; role: 'inline' | 'cover'; width: number; height: number; altText: string };
const inputClass = 'mt-1.5 w-full rounded-lg border border-[#e5e7e4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#bd6849]';
const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];

const MediaImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      assetId: { default: null, parseHTML: (element) => Number(element.getAttribute('data-asset-id')) || null, renderHTML: (attrs) => attrs.assetId ? { 'data-asset-id': String(attrs.assetId) } : {} },
      pendingToken: { default: null, rendered: false },
      width: { default: null, parseHTML: (element) => element.getAttribute('width') ? Number(element.getAttribute('width')) : null, renderHTML: (attrs) => attrs.width ? { width: String(attrs.width), style: `width:${attrs.width}px;max-width:100%` } : {} },
      align: { default: 'center', parseHTML: (element) => element.getAttribute('data-align') ?? 'center', renderHTML: (attrs) => ({ 'data-align': attrs.align, style: `display:block;margin-left:${attrs.align === 'left' ? '0' : attrs.align === 'right' ? 'auto' : 'auto'};margin-right:${attrs.align === 'right' ? '0' : attrs.align === 'left' ? 'auto' : 'auto'}` }) },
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
  const [coverAssetId, setCoverAssetId] = useState(article?.coverAssetId?.toString() ?? '');
  const [coverPreviewUrl, setCoverPreviewUrl] = useState(cover ? `/api/media/${cover.objectKey.split('/').map(encodeURIComponent).join('/')}` : null);
  const [categoryIds, setCategoryIds] = useState(selectedCategoryIds);
  const [content, setContent] = useState(JSON.stringify(article?.content ?? { type: 'doc', content: [{ type: 'paragraph' }] }));
  const [imageSelected, setImageSelected] = useState(false);
  const [linkSelected, setLinkSelected] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const linkSelection = useRef<{ from: number; to: number } | null>(null);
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
    extensions: [StarterKit.configure({ link: { openOnClick: false, autolink: true, protocols: ['http', 'https', 'mailto', 'tel'], HTMLAttributes: { class: 'text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2' } } }), MediaImage.configure({ inline: false, allowBase64: false })],
    content: article?.content ?? { type: 'doc', content: [{ type: 'paragraph' }] },
    editorProps: { attributes: { class: 'prose prose-stone prose-img:my-4 prose-img:max-h-[420px] prose-img:rounded-lg [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_.ProseMirror-selectednode]:outline [&_.ProseMirror-selectednode]:outline-2 [&_.ProseMirror-selectednode]:outline-[#bd6849] [&_.ProseMirror-selectednode]:outline-offset-4 min-h-72 max-w-none p-4 focus:outline-none' } },
    onUpdate: ({ editor: currentEditor }) => updateContent(JSON.stringify(currentEditor.getJSON())),
    onSelectionUpdate: ({ editor: currentEditor }) => {
      setImageSelected(currentEditor.state.selection instanceof NodeSelection && currentEditor.state.selection.node.type.name === 'image');
      setLinkSelected(currentEditor.isActive('link'));
    },
  });

  async function stageImage(file: File, type: 'cover' | 'inline') {
    setNotice(null);
    if (!allowedImageTypes.includes(file.type)) {
      setNotice({ success: false, message: 'Gunakan gambar JPEG, PNG, atau WebP.' });
      return;
    }
    let previewUrl: string | null = null;
    try {
      const compressed = await compressImage(file);
      previewUrl = URL.createObjectURL(compressed.file);
      const staged: StagedImage = { token: crypto.randomUUID(), file: compressed.file, previewUrl, role: type, width: compressed.width, height: compressed.height, altText: file.name.replace(/\.[^.]+$/, '') };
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
          previewUrl = null;
          throw new Error('Klik area isi artikel terlebih dahulu, lalu coba sisipkan gambar lagi.');
        }
      }
      if (type === 'inline') updateContent(JSON.stringify(editor?.getJSON() ?? { type: 'doc', content: [] }));
      setNotice({ success: true, message: type === 'inline' ? 'Preview gambar ditambahkan. Gambar masuk ke MinIO setelah artikel disimpan.' : 'Preview sampul siap. Gambar masuk ke MinIO setelah artikel disimpan.' });
    } catch (error) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setNotice({ success: false, message: error instanceof Error ? error.message : 'File gambar tidak dapat dibaca.' });
    }
  }

  function toggleLink() {
    if (!editor) return;
    if (editor.isActive('link')) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    linkSelection.current = { from: editor.state.selection.from, to: editor.state.selection.to };
    setLinkUrl(editor.getAttributes('link').href ?? '');
    setLinkError('');
    setLinkDialogOpen(true);
  }

  function applyLink() {
    const href = linkUrl.trim();
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(href)) {
      setLinkError('Masukkan URL yang diawali http://, https://, mailto:, atau tel:.');
      return;
    }
    const selection = linkSelection.current;
    if (editor && selection) {
      editor.chain().focus().setTextSelection(selection).setLink({ href }).run();
    }
    setLinkDialogOpen(false);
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
    {linkDialogOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setLinkDialogOpen(false); }}><div role="dialog" aria-modal="true" aria-labelledby="article-link-title" onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyLink(); } }} className="w-full max-w-md rounded-xl border border-[#e5e7e4] bg-white p-5 shadow-xl"><h2 id="article-link-title" className="text-base font-semibold">Sisipkan hyperlink</h2><p className="mt-1 text-xs text-[#777e78]">Masukkan alamat tautan untuk teks yang dipilih.</p><label className="mt-4 block text-xs font-medium">URL<input autoFocus type="url" value={linkUrl} onChange={(event) => { setLinkUrl(event.target.value); setLinkError(''); }} placeholder="https://contoh.com" className={inputClass} /></label>{linkError && <p role="alert" className="mt-2 text-xs text-red-700">{linkError}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setLinkDialogOpen(false)} className="rounded-lg border px-3 py-2 text-xs">Batal</button><button type="button" onClick={applyLink} className="rounded-lg bg-[#30342d] px-3 py-2 text-xs font-medium text-white">Simpan tautan</button></div></div></div>}
    {notice && <Alert variant={notice.success ? 'success' : 'destructive'}><AlertTitle>{notice.success ? 'Berhasil' : 'Gagal'}</AlertTitle><AlertDescription>{notice.message}</AlertDescription></Alert>}
    {article && <input type="hidden" name="id" value={article.id} />}
    <input type="hidden" name="content" value={content} />
    <input type="hidden" name="coverAssetId" value={coverAssetId} />
    <input type="hidden" name="assetIds" value={availableAssets.map((asset) => asset.id).join(',')} />
    <input type="hidden" name="pendingCoverToken" value={coverToken} />
    <input type="hidden" name="categoryIds" value={categoryIds.join(',')} />
    <label className="block text-xs font-medium">Judul artikel *<input className={inputClass} name="title" required maxLength={200} defaultValue={article?.title ?? ''} /></label>
    <label className="block text-xs font-medium">Slug *<input className={inputClass} name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={180} defaultValue={article?.slug ?? ''} placeholder="judul-artikel" /></label>
    <label className="block text-xs font-medium">Ringkasan<textarea className={inputClass} name="excerpt" rows={2} maxLength={500} defaultValue={article?.excerpt ?? ''} /></label>
    <fieldset className="rounded-lg border border-[#e5e7e4] p-4"><legend className="px-1 text-xs font-medium">Kategori</legend>{categories.length ? <div className="flex flex-wrap gap-x-5 gap-y-3">{categories.map((category) => <label key={category.id} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={categoryIds.includes(category.id)} onChange={(event) => setCategoryIds((current) => event.target.checked ? [...new Set([...current, category.id])] : current.filter((id) => id !== category.id))} />{category.name}</label>)}</div> : <p className="text-xs text-[#929791]">Belum ada kategori. Anda dapat menambahkannya dari menu Kategori.</p>}</fieldset>
    <fieldset><legend className="mb-2 text-xs font-medium">Gambar sampul</legend>{coverPreviewUrl && <NextImage data-cover-preview src={coverPreviewUrl} alt={cover?.altText ?? ''} width={800} height={450} unoptimized className="mb-3 max-h-52 w-auto rounded-lg object-cover" />}<input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void stageImage(file, 'cover'); event.target.value = ''; }} /><button type="button" aria-label="Pilih gambar sampul" title="Pilih gambar sampul" disabled={saving} onClick={() => coverInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7e4] px-3 py-2 text-xs disabled:opacity-50"><ImagePlus size={15} />Pilih gambar sampul</button>{coverPreviewUrl && <button type="button" aria-label="Hapus sampul" title="Hapus sampul" className="ml-2 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs text-red-700" onClick={() => { stagedImages.filter((item) => item.role === 'cover').forEach((item) => URL.revokeObjectURL(item.previewUrl)); setStagedImages((items) => items.filter((item) => item.role !== 'cover')); setCoverPreviewUrl(null); setCoverToken(''); setCoverAssetId(''); }}><X size={15} />Hapus sampul</button>}{stagedImages.filter((item) => item.role === 'cover').map((item) => <p key={item.token} className="mt-1 text-[10px] text-[#929791]">{item.file.name} · belum disimpan</p>)}</fieldset>
    <section><div className="mb-2 flex flex-wrap gap-2"><button type="button" aria-label="Tebal" title="Tebal" disabled={!editor} onClick={() => editor?.chain().focus().toggleBold().run()} className="rounded border p-2 text-xs disabled:opacity-50"><Bold size={15} /></button><button type="button" aria-label="Miring" title="Miring" disabled={!editor} onClick={() => editor?.chain().focus().toggleItalic().run()} className="rounded border p-2 text-xs disabled:opacity-50"><Italic size={15} /></button><button type="button" aria-label={linkSelected ? 'Hyperlink aktif — klik untuk menghapus' : 'Sisipkan hyperlink'} title={linkSelected ? 'Hyperlink aktif — klik untuk menghapus' : 'Sisipkan hyperlink'} aria-pressed={linkSelected} disabled={!editor} onClick={toggleLink} className={`rounded border p-2 text-xs disabled:opacity-50 ${linkSelected ? 'border-[#bd6849] bg-[#bd6849]/10 text-[#9c4e34]' : ''}`}><Link2 size={15} /></button><button type="button" aria-label="Daftar bullet" title="Daftar bullet" aria-pressed={!!editor?.isActive('bulletList')} disabled={!editor} onClick={() => editor?.chain().focus().toggleBulletList().run()} className={`rounded border p-2 text-xs disabled:opacity-50 ${editor?.isActive('bulletList') ? 'border-[#bd6849] bg-[#bd6849]/10 text-[#9c4e34]' : ''}`}><List size={15} /></button><button type="button" aria-label="Daftar bernomor" title="Daftar bernomor" aria-pressed={!!editor?.isActive('orderedList')} disabled={!editor} onClick={() => editor?.chain().focus().toggleOrderedList().run()} className={`rounded border p-2 text-xs disabled:opacity-50 ${editor?.isActive('orderedList') ? 'border-[#bd6849] bg-[#bd6849]/10 text-[#9c4e34]' : ''}`}><ListOrdered size={15} /></button><input ref={inlineInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void stageImage(file, 'inline'); event.target.value = ''; }} /><button type="button" aria-label="Sisipkan gambar" title="Sisipkan gambar" disabled={saving || !editor} onClick={() => inlineInputRef.current?.click()} className="rounded border p-2 text-xs disabled:opacity-50"><ImagePlus size={15} /></button><button type="button" aria-label="Perbesar gambar" title="Perbesar gambar" disabled={!editor || !imageSelected} onClick={() => { const attrs = editor?.getAttributes('image'); if (attrs) editor?.chain().focus().updateAttributes('image', { width: Math.max(80, Number(attrs.width || 320) + 80) }).run(); }} className="rounded border p-2 text-xs disabled:opacity-50"><Maximize2 size={15} /></button><button type="button" aria-label="Rata kiri" title="Rata kiri" disabled={!editor || !imageSelected} onClick={() => editor?.chain().focus().updateAttributes('image', { align: 'left' }).run()} className="rounded border p-2 text-xs disabled:opacity-50"><AlignLeft size={15} /></button><button type="button" aria-label="Rata tengah" title="Rata tengah" disabled={!editor || !imageSelected} onClick={() => editor?.chain().focus().updateAttributes('image', { align: 'center' }).run()} className="rounded border p-2 text-xs disabled:opacity-50"><AlignCenter size={15} /></button><button type="button" aria-label="Rata kanan" title="Rata kanan" disabled={!editor || !imageSelected} onClick={() => editor?.chain().focus().updateAttributes('image', { align: 'right' }).run()} className="rounded border p-2 text-xs disabled:opacity-50"><AlignRight size={15} /></button><button type="button" aria-label="Hapus gambar terpilih" title="Hapus gambar terpilih" disabled={!editor || !imageSelected} onClick={() => editor?.chain().focus().deleteSelection().run()} className="rounded border p-2 text-xs text-red-700 disabled:opacity-50"><Trash2 size={15} /></button></div><div className="rounded-lg border border-[#e5e7e4] bg-white"><EditorContent editor={editor} /></div><p className="mt-2 text-[10px] text-[#929791]">Pilih gambar untuk mengatur ukuran/perataan atau menghapusnya. Gambar baru diunggah saat artikel disimpan.</p></section>
    <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isFeatured" defaultChecked={article?.isFeatured ?? false} /> Jadikan artikel unggulan</label>
    <div className="flex flex-wrap justify-end gap-3 border-t pt-4"><button type="submit" name="publish" value="" disabled={pending || saving} className="rounded-lg border px-4 py-2.5 text-xs disabled:opacity-50">{pending || saving ? 'Menyimpan…' : 'Simpan sebagai draft'}</button><button type="submit" name="publish" value="on" disabled={pending || saving} className="rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white disabled:opacity-50">{pending || saving ? 'Menyimpan…' : article?.publishedAt ? 'Simpan & terbitkan' : 'Terbitkan artikel'}</button></div>
  </form>;
}
