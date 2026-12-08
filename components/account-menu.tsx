import Link from 'next/link';
import { LogOut, UserRound } from 'lucide-react';
import { logoutReader } from '@/app/login/actions';
import { getSessionUser } from '@/src/lib/session';

const pill = 'inline-flex items-center gap-1.5 rounded-full border border-[#e9e7e1] bg-[#f8f7f4]/95 px-4 py-2 text-xs text-[#8b5e49] shadow-sm backdrop-blur transition hover:text-[#bd6849] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5e49]';

export async function AccountMenu({ next = '/' }: { next?: string }) {
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href={`/login?next=${encodeURIComponent(next)}`} className={pill}>Masuk</Link>
        <Link href={`/daftar?next=${encodeURIComponent(next)}`} className={pill}>Daftar</Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      {user.role === 'admin' && <Link href="/admin" className={pill}>Admin</Link>}
      <span className={`${pill} max-w-40 cursor-default`}><UserRound size={14} aria-hidden="true" /><span className="truncate">{user.name || user.username || 'Akun'}</span></span>
      <form action={logoutReader}>
        <input type="hidden" name="next" value={next} />
        <button className={pill} aria-label="Keluar"><LogOut size={14} aria-hidden="true" />Keluar</button>
      </form>
    </div>
  );
}
