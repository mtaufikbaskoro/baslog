import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, BookOpen, CirclePlus, FileText, FolderOpen, LayoutDashboard, LogOut, Search, Settings2, Users } from 'lucide-react';
import { Suspense } from 'react';
import { logout } from '@/app/login/actions';
import { requireAdmin } from '@/app/lib/session';
import { db } from '@/src/prisma/db';

export default function AdminPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" aria-label="Memuat dashboard" />}><AdminContent /></Suspense>;
}

async function AdminContent() {
  const user = await requireAdmin();
  const [posts, published, categories, users] = await Promise.all([
    db.orm.public.Post.all(),
    db.orm.public.Post.where((post) => post.publishedAt.isNotNull()).all(),
    db.orm.public.Category.all(),
    db.orm.public.User.all(),
  ]);
  const recentPosts = [...posts].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 6);

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#222722]">
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-[248px] flex-col border-r border-[#e9ebed] bg-white px-5 py-7 lg:flex">
        <Link href="/" className="px-3 font-serif text-2xl font-semibold tracking-tight">Baslog<span className="text-[#bd6849]">.</span></Link>
        <p className="mb-3 mt-12 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1a6a2]">Workspace</p>
        <nav className="space-y-1 text-[13px]">
          <a href="#overview" className="flex items-center gap-3 rounded-lg bg-[#f4f2ed] px-3 py-2.5 font-medium text-[#34372f]"><LayoutDashboard size={16} /> Dashboard</a>
          <a href="#articles" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><FileText size={16} /> Artikel <span className="ml-auto rounded-md bg-[#f1f2f0] px-2 py-0.5 text-[10px]">{posts.length}</span></a>
          <a href="#categories" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><FolderOpen size={16} /> Kategori</a>
          <a href="#authors" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><Users size={16} /> Penulis</a>
        </nav>
        <p className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1a6a2]">Preferensi</p>
        <a href="#settings" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#737a75] hover:bg-[#f7f8f6]"><Settings2 size={16} /> Pengaturan</a>
        <div className="mt-auto rounded-xl bg-[#f7f6f2] p-4"><p className="text-xs font-semibold">Ruang menulis Anda</p><p className="mt-1 text-[11px] leading-5 text-[#858981]">Simpan ide, tulis cerita, dan bagikan kepada dunia.</p><Link href="/" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#ad6245]">Lihat situs <ArrowUpRight size={12} /></Link></div>
        <div className="mt-5 flex items-center justify-between border-t border-[#eceeeb] pt-4"><div className="min-w-0"><p className="truncate text-xs font-medium">{user.name || user.email}</p><p className="mt-0.5 text-[10px] text-[#929791]">Administrator</p></div><form action={logout}><button aria-label="Keluar" className="rounded-md p-2 text-[#878d88] hover:bg-[#f4f5f3] hover:text-[#bd6849]"><LogOut size={15} /></button></form></div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-[5] flex h-[68px] items-center justify-between border-b border-[#e9ebed] bg-white/90 px-5 backdrop-blur sm:px-8 lg:px-10">
          <div className="flex items-center gap-2 text-xs text-[#949a95]"><span className="lg:hidden font-serif text-lg font-semibold text-[#222722]">Baslog<span className="text-[#bd6849]">.</span></span><span className="hidden lg:inline">Workspace</span><span className="hidden lg:inline">/</span><span className="font-medium text-[#353a35]">Dashboard</span></div>
          <div className="flex items-center gap-3"><Link href="/" className="hidden text-xs text-[#737a75] hover:text-[#bd6849] sm:block">Lihat situs</Link><span className="h-8 w-8 rounded-full bg-[#efe8df] text-center text-xs font-semibold leading-8 text-[#875d47]">{(user.name || user.email).charAt(0).toUpperCase()}</span><form action={logout} className="lg:hidden"><button aria-label="Keluar" className="p-2 text-[#737a75]"><LogOut size={16} /></button></form></div>
        </header>

        <section id="overview" className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">Ruang admin</p><h1 className="mt-2 font-serif text-3xl tracking-tight sm:text-[34px]">Selamat datang{user.name ? `, ${user.name}` : ''}.</h1><p className="mt-2 text-[13px] text-[#858b86]">Berikut ringkasan aktivitas konten Baslog.</p></div><Link href="#articles" className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#bd6849]"><CirclePlus size={15} /> Mulai kelola artikel</Link></div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total artikel" value={posts.length} icon={<FileText size={17} />} note="Semua artikel tersimpan" tone="sand" />
            <StatCard title="Sudah terbit" value={published.length} icon={<BookOpen size={17} />} note="Artikel tersedia untuk pembaca" tone="green" />
            <StatCard title="Kategori" value={categories.length} icon={<FolderOpen size={17} />} note="Topik untuk mengelompokkan artikel" tone="blue" />
            <StatCard title="Pengguna" value={users.length} icon={<Users size={17} />} note="Akun di workspace" tone="rose" />
          </div>

          <section id="articles" className="mt-8 overflow-hidden rounded-xl border border-[#e8eaeb] bg-white">
            <div className="flex flex-col justify-between gap-4 border-b border-[#eceeed] px-5 py-5 sm:flex-row sm:items-center sm:px-6"><div><h2 className="text-sm font-semibold">Artikel terbaru</h2><p className="mt-1 text-[11px] text-[#929791]">Kelola dan pantau konten yang terakhir diperbarui.</p></div><div className="flex gap-2"><label className="flex min-w-0 items-center gap-2 rounded-lg border border-[#e8eae8] px-3 py-2 text-[#929791]"><Search size={14} /><input aria-label="Cari artikel" placeholder="Cari artikel..." className="w-full bg-transparent text-xs text-[#333] outline-none placeholder:text-[#a5aaa5] sm:w-36" /></label><a href="#articles" className="rounded-lg border border-[#e8eae8] px-3 py-2 text-xs text-[#636a64] hover:bg-[#f8f8f6]">Semua</a></div></div>
            {recentPosts.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead><tr className="bg-[#fafbf9] text-[10px] font-medium uppercase tracking-wider text-[#969c96]"><th className="px-6 py-3">Judul artikel</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Terakhir diubah</th><th className="px-4 py-3">Slug</th><th className="px-6 py-3 text-right">Aksi</th></tr></thead><tbody>{recentPosts.map((post) => <tr key={post.id} className="border-t border-[#f0f1ef] text-xs"><td className="max-w-[280px] px-6 py-4"><p className="truncate font-medium text-[#353a35]">{post.title}</p><p className="mt-1 truncate text-[10px] text-[#a0a59f]">{post.excerpt || 'Belum ada ringkasan'}</p></td><td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] ${post.publishedAt ? 'bg-[#edf5ed] text-[#557a58]' : 'bg-[#f4f1e9] text-[#95804f]'}`}><span className={`h-1.5 w-1.5 rounded-full ${post.publishedAt ? 'bg-[#6f9b71]' : 'bg-[#b99b54]'}`} />{post.publishedAt ? 'Terbit' : 'Draft'}</span></td><td className="whitespace-nowrap px-4 py-4 text-[#777e78]">{new Date(post.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td><td className="max-w-36 truncate px-4 py-4 text-[#929791]">/{post.slug}</td><td className="px-6 py-4 text-right"><Link href={`/artikel/${post.slug}`} className="inline-flex items-center gap-1 text-[11px] font-medium text-[#777e78] hover:text-[#bd6849]">Lihat <ArrowUpRight size={12} /></Link></td></tr>)}</tbody></table></div> : <div className="px-6 py-16 text-center"><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f5f3ee] text-[#a58b75]"><FileText size={18} /></div><p className="mt-4 text-sm font-medium">Belum ada artikel</p><p className="mt-1 text-xs text-[#929791]">Artikel yang Anda buat akan muncul di sini.</p></div>}
            <div className="flex items-center justify-between border-t border-[#eceeed] px-6 py-3 text-[10px] text-[#929791]"><span>Menampilkan {recentPosts.length} dari {posts.length} artikel</span><span className="inline-flex items-center gap-1">Pembaruan terbaru <ArrowDownRight size={12} /></span></div>
          </section>
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><div id="categories" className="rounded-xl border border-[#e8eaeb] bg-white p-5"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f1f3ed] text-[#718065]"><FolderOpen size={16} /></span><div><p className="text-xs font-semibold">Kategori</p><p className="mt-1 text-[10px] text-[#929791]">{categories.length} kategori tersedia</p></div></div></div><div id="authors" className="rounded-xl border border-[#e8eaeb] bg-white p-5"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5f0eb] text-[#a1775a]"><Users size={16} /></span><div><p className="text-xs font-semibold">Penulis</p><p className="mt-1 text-[10px] text-[#929791]">{users.length} pengguna terdaftar</p></div></div></div></div>
          <p className="mt-8 text-center text-[10px] text-[#a3a8a3]">Baslog Admin · Dibuat untuk mengelola cerita Anda</p>
        </section>
      </div>
    </main>
  );
}

function StatCard({ title, value, icon, note, tone }: { title: string; value: number; icon: React.ReactNode; note: string; tone: 'sand' | 'green' | 'blue' | 'rose' }) {
  const colors = { sand: 'bg-[#f5f0e9] text-[#a87854]', green: 'bg-[#edf3ed] text-[#66816a]', blue: 'bg-[#edf2f5] text-[#668294]', rose: 'bg-[#f5eeee] text-[#a87670]' };
  return <div className="rounded-xl border border-[#e8eaeb] bg-white p-5"><div className="flex items-center justify-between"><span className="text-xs text-[#7d847e]">{title}</span><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${colors[tone]}`}>{icon}</span></div><p className="mt-4 font-serif text-3xl">{value}</p><p className="mt-1 text-[10px] text-[#a0a59f]">{note}</p></div>;
}
