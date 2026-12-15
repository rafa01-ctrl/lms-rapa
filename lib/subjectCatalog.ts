/**
 * Katalog mata pelajaran standar SMK (umum + kejuruan per jurusan).
 * Dipakai halaman Tambah Mapel supaya admin bisa "tinggal pilih" mapel
 * yang belum ada di tabel, atau menulis manual mapel di luar katalog.
 */
export type CatalogSubject = {
  name: string;
  code: string;
  description: string;
};

export const SUBJECT_CATALOG: CatalogSubject[] = [
  // Umum
  { name: 'Matematika', code: 'MTK', description: 'Penguatan logika matematis: aljabar, fungsi, statistika, dan penerapannya sehari-hari.' },
  { name: 'Bahasa Indonesia', code: 'BIND', description: 'Peningkatan kemampuan berbahasa Indonesia yang baik dan benar, sastra, dan menulis kreatif.' },
  { name: 'Bahasa Inggris', code: 'BING', description: 'Pengembangan keterampilan menyimak, berbicara, membaca, dan menulis dalam bahasa Inggris.' },
  { name: 'PPKn', code: 'PKN', description: 'Pendidikan kewargaan: hak dan kewajiban warga negara serta sikap berdemokrasi.' },
  { name: 'Pendidikan Agama Islam', code: 'PAI', description: 'Pendidikan agama dan akhlak mulia untuk membentuk karakter siswa.' },
  { name: 'PJOK', code: 'PJOK', description: 'Kebugaran jasmani, olahraga, dan kesehatan untuk membangun tubuh yang sehat.' },
  { name: 'Informatika', code: 'INF', description: 'Pengenalan teknologi informasi: pengolahan data, algoritma, dan dampak teknologi.' },

  // PPLG
  { name: 'Pemrograman Web', code: 'PWEB', description: 'Belajar membangun halaman web dengan HTML, CSS, dan JavaScript mulai dari struktur dasar hingga layout responsif.' },
  { name: 'Basis Data', code: 'BD', description: 'Mengenal konsep basis data relasional, perancangan tabel, dan penguasaan query SQL untuk mengelola data.' },
  { name: 'Pemrograman Berorientasi Objek', code: 'PBO', description: 'Dasar pemrograman berorientasi objek: class, object, inheritance, dan penerapannya dalam studi kasus aplikasi.' },
  { name: 'Dasar-Dasar Pemrograman', code: 'DDP', description: 'Pengenalan logika, algoritma, dan dasar penulisan program untuk pemula.' },
  { name: 'Desain Antarmuka Pengguna', code: 'UIUX', description: 'Merancang antarmuka pengguna yang mudah dipakai: wireframe, prototyping, dan prinsip desain.' },
  { name: 'Pengembangan Gim 2D', code: 'GIM', description: 'Dasar pengembangan gim 2D: game loop, sprite, level design, dan publikasi gim sederhana.' },

  // Perhotelan
  { name: 'Front Office', code: 'FO', description: 'Prosedur penerimaan tamu, check-in/check-out, reservasi, dan pelayanan front office hotel.' },
  { name: 'Housekeeping', code: 'HK', description: 'Pengelolaan kebersihan kamar dan area publik hotel beserta standar layanannya.' },
  { name: 'Food & Beverage Product', code: 'FBP', description: 'Teknik dasar mengolah makanan: food product, higiene, dan standar dapur hotel.' },
  { name: 'Food & Beverage Service', code: 'FBS', description: 'Teknik penyajian makanan dan minuman di restoran serta tata cara pelayanan yang baik.' },
  { name: 'Bahasa Inggris Perhotelan', code: 'ENGHTL', description: 'Penguatan bahasa Inggris untuk komunikasi pelayanan perhotelan dengan tamu.' },
  { name: 'Perhotelan Dasar', code: 'PHD', description: 'Pengenalan industri perhotelan, struktur organisasi hotel, dan etika pelayanan.' },

  // DKV
  { name: 'Desain Grafika', code: 'DG', description: 'Menguasai aplikasi desain grafis: komposisi, warna, dan pembuatan media promosi.' },
  { name: 'Ilustrasi Digital', code: 'ILUS', description: 'Teknik menggambar digital dengan tablet: sketsa, coloring, dan gaya ilustrasi.' },
  { name: 'Fotografi Digital', code: 'FOTO', description: 'Teknik dasar fotografi: komposisi, pencahayaan, dan pengolahan foto digital.' },
  { name: 'Tipografi', code: 'TYPO', description: 'Pengenalan tipografi: anatomi huruf, pemilihan font, dan penerapannya dalam desain.' },
  { name: 'Animasi 2D', code: 'ANIM', description: 'Prinsip dasar animasi 2D: timeline, keyframe, dan produksi animasi pendek.' },
  { name: 'Desain Media Interaktif', code: 'DMI', description: 'Perancangan media interaktif seperti presentasi digital, aplikasi multimedia, dan UI sederhana.' },

  // MPLB
  { name: 'Kearsipan', code: 'ARSIP', description: 'Sistem penyimpanan dan penataan arsip perkantoran dengan metode abjad, angka, dan subjek.' },
  { name: 'Perkantoran Modern', code: 'PM', description: 'Praktik administrasi perkantoran modern: agenda, notulen, dan koordinasi kantor.' },
  { name: 'Aplikasi Perkantoran', code: 'APP', description: 'Penggunaan aplikasi perkantoran (Word, Excel, Presentasi) untuk pekerjaan administrasi.' },
  { name: 'Korespondensi Bisnis', code: 'KORBIS', description: 'Teknik menyusun surat-menyurat bisnis resmi beserta format dan etikanya.' },
  { name: 'Kebijaksanaan Perkantoran', code: 'KBK', description: 'Etika kerja, komunikasi kantor, dan tata krama layanan bisnis.' },
  { name: 'Layanan Bisnis', code: 'LBN', description: 'Pengenalan layanan bisnis: customer service, pengelolaan pesanan, dan hubungan pelanggan.' },

  // TJKT
  { name: 'Administrasi Sistem Jaringan', code: 'ASJ', description: 'Instalasi dan administrasi server: konfigurasi layanan jaringan pada sistem operasi server.' },
  { name: 'Jaringan Dasar', code: 'JD', description: 'Dasar-dasar jaringan komputer: topologi, perangkat jaringan, dan pengalamatan IP.' },
  { name: 'Teknologi Jaringan Berbasis Luas (WAN)', code: 'WAN', description: 'Konsep jaringan luas (WAN), teknologi konektivitas antar-lokasi, dan konfigurasinya.' },
  { name: 'Komunikasi Data', code: 'KD', description: 'Proses pertukaran data antar perangkat: protokol, media transmisi, dan encoding.' },
  { name: 'Troubleshooting Jaringan', code: 'TRB', description: 'Metode diagnosis dan perbaikan gangguan jaringan secara sistematis.' },
  { name: 'Konfigurasi Perangkat Jaringan', code: 'KPJ', description: 'Praktik konfigurasi router, switch, dan perangkat jaringan lainnya.' },

  // Pemasaran
  { name: 'Dasar-Dasar Pemasaran', code: 'DDPMSR', description: 'Konsep dasar pemasaran: kebutuhan pasar, segmentasi, dan bauran pemasaran.' },
  { name: 'Pemasaran Digital', code: 'PDM', description: 'Strategi promosi di media sosial dan digital: konten, iklan, dan analitik.' },
  { name: 'Manajemen Penjualan', code: 'MJP', description: 'Teknik penjualan, komunikasi dengan pelanggan, dan manajemen target penjualan.' },
  { name: 'Kewirausahaan', code: 'KWU', description: 'Menumbuhkan pola pikir wirausaha: ide bisnis, penyusunan rencana usaha, dan keuangan sederhana.' },
  { name: 'Penataan Produk', code: 'TPP', description: 'Teknik display dan penataan produk agar menarik di rak maupun etalase digital.' },
  { name: 'Komunikasi Pemasaran', code: 'KPM', description: 'Perencanaan dan evaluasi komunikasi pemasaran: iklan, promosi, dan hubungan masyarakat.' },
];
