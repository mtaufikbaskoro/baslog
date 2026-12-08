import {
  CHEAP_TLDS, FLAG_THRESHOLD, GAMBLING_DOMAIN_WORDS, REJECT_THRESHOLD, SCORE_A, SCORE_B, SCORE_C,
  SCORE_CONTACT, SCORE_DUPLICATE, SCORE_GAMBLING_DOMAIN, SCORE_LINK, SCORE_NEW_ACCOUNT_LINK,
  SCORE_STYLE, TIER_A, TIER_B, TIER_C,
} from './spam-dictionary';

export type SpamCategory = 'judi' | 'tautan' | 'duplikat';
export type SpamVerdict = {
  score: number;
  /** Kode internal untuk admin/server, jangan dikirim ke klien. */
  reasons: string[];
  /** Kategori aman untuk ditampilkan ke penulis. */
  category: SpamCategory | null;
  action: 'reject' | 'flag' | 'allow';
};

export type SpamContext = {
  accountAgeMs?: number;
  isDuplicate?: boolean;
  extraTerms?: readonly string[];
};

const ZERO_WIDTH = /[\u200b-\u200f\u2060\ufeff\u00ad]/g;
const LEET_BASE: Record<string, string> = { '0': 'o', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

function clean(input: string) {
  return input.normalize('NFKC').replace(ZERO_WIDTH, '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
function squeeze(text: string) {
  return text.replace(/([a-z])\1{2,}/g, '$1');
}
function leet(text: string, one: 'i' | 'l') {
  return text.replace(/[0-9@$!]/g, (char) => (char === '1' ? one : LEET_BASE[char] ?? char));
}

/** Varian teks untuk pencocokan: biasa dan leet, dengan spasi dan tanpa pemisah. */
export function normalizeVariants(input: string) {
  const plain = squeeze(clean(input));
  const bases = [plain, leet(plain, 'i'), leet(plain, 'l')];
  const spaced = [...new Set(bases.map((text) => text.replace(/[^a-z0-9]+/g, ' ').trim()))];
  const collapsed = [...new Set(bases.map((text) => text.replace(/[^a-z0-9]+/g, '')))];
  return { spaced, collapsed };
}

function squash(term: string) {
  return term.replace(/[^a-z0-9]+/g, '');
}
function hasWord(spacedTexts: string[], term: string) {
  const pattern = new RegExp(`(?:^| )${term.replace(/[^a-z0-9]+/g, ' ').trim().replace(/ /g, ' +')}(?: |$)`);
  return spacedTexts.some((text) => pattern.test(text));
}

const URL_PATTERN = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|id|co|io|me|info|biz|xyz|top|site|online|vip|club|icu|click|live|link|cc|win|bet)\b(?:\/\S*)?/gi;
const CONTACT_PATTERN = /(?:\bt\.me\/|\bwa\.me\/|\bbit\.ly\/|\btelegram\b.*@\w+|(?:\+?62|\b0)\s*8[\d\s.-]{8,14}\d)/i;

export function evaluateComment(body: string, context: SpamContext = {}): SpamVerdict {
  const { spaced, collapsed } = normalizeVariants(body);
  const reasons: string[] = [];
  let dictionaryScore = 0;
  let linkScore = 0;
  let styleScore = 0;
  let duplicateScore = 0;
  const extra = (context.extraTerms ?? []).map((term) => clean(term).trim()).filter(Boolean);

  for (const term of [...TIER_A, ...extra]) {
    const key = squash(term);
    if (key.length >= 4 && collapsed.some((text) => text.includes(key))) {
      dictionaryScore += SCORE_A;
      reasons.push(`A:${term}`);
      break;
    }
  }
  for (const term of TIER_B) {
    if (hasWord(spaced, term) || (term.includes(' ') && collapsed.some((text) => text.includes(squash(term))))) {
      dictionaryScore += SCORE_B;
      reasons.push(`B:${term}`);
    }
  }
  for (const term of TIER_C) {
    if (hasWord(spaced, term)) {
      dictionaryScore += SCORE_C;
      reasons.push(`C:${term}`);
    }
  }

  const original = body.normalize('NFKC').replace(ZERO_WIDTH, '');
  const urls = original.match(URL_PATTERN) ?? [];
  if (urls.length) {
    linkScore += SCORE_LINK;
    reasons.push('link');
    const gamblingDomain = urls.some((url) => {
      const host = url.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] ?? '';
      const tld = host.split('.').pop() ?? '';
      return GAMBLING_DOMAIN_WORDS.some((word) => host.includes(word)) || CHEAP_TLDS.includes(tld);
    });
    if (gamblingDomain) {
      linkScore += SCORE_GAMBLING_DOMAIN;
      reasons.push('domain-judi');
    }
    if (context.accountAgeMs !== undefined && context.accountAgeMs < 24 * 60 * 60 * 1000) {
      linkScore += SCORE_NEW_ACCOUNT_LINK;
      reasons.push('akun-baru-link');
    }
  }
  if (CONTACT_PATTERN.test(original)) {
    linkScore += SCORE_CONTACT;
    reasons.push('kontak');
  }

  const symbols = original.match(/[\u{1F4B0}\u{1F4B5}\u{1F4B8}\u{1F3B2}\u{1F3B0}\u{1F911}]/gu) ?? [];
  const letters = original.replace(/[^a-zA-Z]/g, '');
  const upper = letters.replace(/[^A-Z]/g, '');
  if (symbols.length >= 4 || (letters.length >= 20 && upper.length / letters.length > 0.6)) {
    styleScore += SCORE_STYLE;
    reasons.push('gaya');
  }
  if (context.isDuplicate) {
    duplicateScore += SCORE_DUPLICATE;
    reasons.push('duplikat');
  }

  const score = dictionaryScore + linkScore + styleScore + duplicateScore;
  const action = score >= REJECT_THRESHOLD ? 'reject' : score >= FLAG_THRESHOLD ? 'flag' : 'allow';
  let category: SpamCategory | null = null;
  if (action !== 'allow') {
    if (duplicateScore && duplicateScore >= dictionaryScore && duplicateScore >= linkScore) category = 'duplikat';
    else category = linkScore > dictionaryScore ? 'tautan' : 'judi';
  }
  return { score, reasons, category, action };
}

export const REJECTION_MESSAGES: Record<SpamCategory, string> = {
  judi: 'Komentar ditolak karena mengandung istilah yang terkait judi online/slot. Hapus kata tersebut lalu kirim ulang.',
  tautan: 'Komentar ditolak karena memuat tautan atau kontak (WA/Telegram). Hapus tautan tersebut lalu kirim ulang.',
  duplikat: 'Komentar yang sama sudah Anda kirim. Mohon tidak mengulang.',
};
