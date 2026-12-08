// Kamus penyaring spam judi/slot online. Dipakai oleh spam-filter.ts.
// Istilah sudah dalam bentuk huruf kecil. Judi online sering berganti istilah:
// admin juga dapat menambah istilah lewat SiteSetting `moderation.extraTerms`.

/** Tingkat A: hampir pasti judi. Skor 100 => komentar ditolak otomatis. */
export const TIER_A: readonly string[] = [
  'judi online', 'judol', 'slot gacor', 'slot online', 'situs slot', 'agen slot', 'link slot',
  'slot88', 'slot777', 'slot pulsa', 'slot dana', 'slot receh', 'maxwin', 'rtp slot', 'rtp live',
  'bocoran slot', 'pola slot', 'togel', 'toto macau', 'bandar togel', 'bandar bola', 'bandarq',
  'bandar judi', 'judi bola', 'judi poker', 'poker online', 'sbobet', 'pkv games', 'domino qq',
  'dominoqq', 'joker123', 'situs gacor', 'slot demo', 'casino online', 'taruhan bola',
  'agen judi', 'situs judi', 'link alternatif slot', 'daftar slot', 'login slot',
];

/** Tingkat B: kuat. Skor 50 per istilah berbeda. */
export const TIER_B: readonly string[] = [
  'gacor', 'jackpot', 'jp paus', 'scatter', 'zeus', 'gates of olympus', 'sweet bonanza',
  'starlight princess', 'mahjong ways', 'pragmatic play', 'pg soft', 'deposit pulsa', 'depo 5k',
  'depo 10k', 'depo 25k', 'tanpa potongan', 'bonus new member', 'bonus deposit', 'bonus 100',
  'freebet', 'free spin', 'cashback slot', 'rollingan', 'wd cepat', 'wd lancar', 'withdraw cepat',
  'link alternatif', 'link resmi', 'anti rungkad', 'anti lag', 'server thailand', 'server kamboja',
];

/** Tingkat C: lemah. Skor 15 per istilah berbeda; hanya menambah skor. */
export const TIER_C: readonly string[] = [
  'slot', 'bet', 'spin', 'cuan', 'hoki', 'menang besar', 'modal receh', 'daftar sekarang',
  'klik link', 'hubungi wa', 'chat telegram', 'bio', 'jam gacor',
];

export const SCORE_A = 100;
export const SCORE_B = 50;
export const SCORE_C = 15;
export const SCORE_LINK = 40;
export const SCORE_GAMBLING_DOMAIN = 60;
export const SCORE_CONTACT = 50;
export const SCORE_STYLE = 20;
export const SCORE_NEW_ACCOUNT_LINK = 30;
export const SCORE_DUPLICATE = 50;

export const REJECT_THRESHOLD = 100;
export const FLAG_THRESHOLD = 40;

/** Kata pada nama domain yang lazim dipakai situs judi. */
export const GAMBLING_DOMAIN_WORDS: readonly string[] = [
  'slot', 'gacor', 'toto', 'togel', 'bet', 'win', 'jp', '88', '777', 'judi', 'casino', 'maxwin',
];
export const CHEAP_TLDS: readonly string[] = ['xyz', 'top', 'site', 'online', 'vip', 'club', 'icu', 'click', 'live'];
