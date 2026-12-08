import { evaluateComment } from '../src/lib/moderation/spam-filter';

const reject = [
  'Coba main slot gacor hari ini maxwin terus',
  'S.L.0.T G4C0R link alternatif',
  's l o t   o n l i n e',
  'ＳＬＯＴ ＧＡＣＯＲ',
  'daftar di judi online sekarang',
  'Bandar Togel terpercaya',
  'slooot gaaacor mantap',
  'cek https://slotwin88.xyz wa.me/628123456789',
  'JUDOL bikin rugi tapi kunjungi situs slot ini',
];
const allow = [
  'Tulisan yang bagus, terima kasih sudah berbagi!',
  'Saya setuju dengan poin kedua, sangat relevan.',
  'Kami menyediakan slot waktu untuk diskusi setiap Jumat.',
  'Toto adalah nama kucing saya, lucu sekali.',
  'Better late than never, artikelnya membantu.',
  'Harganya 5k saja untuk satu porsi.',
];
let failed = 0;
for (const text of reject) {
  const v = evaluateComment(text);
  if (v.action !== 'reject') { failed++; console.error('SEHARUSNYA DITOLAK:', text, v); }
}
for (const text of allow) {
  const v = evaluateComment(text);
  if (v.action !== 'allow') { failed++; console.error('SEHARUSNYA LOLOS:', text, v); }
}
console.log(failed ? `${failed} gagal` : 'Semua uji filter lolos');
process.exitCode = failed ? 1 : 0;
