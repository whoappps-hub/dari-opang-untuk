export interface AnniversaryConfig {
  namaPasangan: string;
  namaSaya: string;
  lamaHubungan: string;
  isiSurat: string;
  fotoPuzzle: string;
  laguUrl: string;
}

/**
 * Ubah data di objek ini sesuai kisah kamu dan pasangan.
 * Untuk foto dan lagu, simpan file di folder /public dengan nama:
 * - /public/foto-puzzle.jpeg
 * - /public/lagu.mp3
 */
export const ANNIVERSARY_CONFIG: AnniversaryConfig = {
  namaPasangan: 'Viiii',
  namaSaya: 'Opang',
  lamaHubungan: 'Tebak Berapa lama kita?',
  isiSurat: `

Makasiii yak udah hadir dan nemenin hampir tiap hari. Dari tawa sederhana, cerita panjang di malam hari, sampai momen marah yang tetap jadi momen terburuk — semuanya terasa jauh lebih bervariasi karena ada kamu terus.

Aku tau, kalo aku ga kayak orang orang kamu kmu temuin di masa lalu kamu. Kadang ada salah paham, kadang ada capek yang ga sempet kita bilang(takut salah paham). Tapi aku tau aku bakal usahain kamu, Aku tau aku bakal mertahanin kamu, semoga kamu juga kayak gtu.

Semoga 2027 dan seterusnya, kita bisa terus sama sama, bebarengan, dan nyiptain lebih banyak kenangan kecil yang nantinya aku inget dan kamu juga inget.

Terima kasih ya, I still need you to reach that goal..`,
  fotoPuzzle: '/foto-puzzle.jpeg',
  laguUrl: '/lagu.mp3',
};
