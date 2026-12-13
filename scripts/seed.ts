/**
 * Seed data demo LMS SMK Citra Negara.
 * - 6 jurusan: PPLG, Perhotelan, DKV, MPLB, TJKT, Pemasaran.
 * - Setiap jurusan punya kelas X dan XI, mata pelajaran umum + kejuruan,
 *   guru pengampu per mapel, dan banyak siswa.
 * - Mengisi materi, tugas, quiz, nilai, pengumuman, dan submission
 *   supaya semua dashboard tidak kosong.
 *
 * Jalankan: npm run seed
 */
import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// dotenv hanya memuat .env; .env.local (dibuat oleh scripts/dev.ts) harus dimuat juga.
const root = join(__dirname, '..');
for (const file of ['.env', '.env.local']) {
  const path = join(root, file);
  if (existsSync(path)) dotenv.config({ path, quiet: true, override: true });
}

import { connectDB } from '../lib/db';
import User from '../models/User';
import Class from '../models/Class';
import Subject from '../models/Subject';
import Material from '../models/Material';
import Assignment from '../models/Assignment';
import Quiz from '../models/Quiz';
import Grade from '../models/Grade';
import Announcement from '../models/Announcement';
import Submission from '../models/Submission';
import QuizAttempt from '../models/QuizAttempt';
import { hashPassword } from '../lib/auth';

/** Deskripsi singkat tiap mapel kejuruan & umum, biar kolom Deskripsi tidak kosong. */
const DESKRIPSI_MAPEL: Record<string, string> = {
  // PPLG
  PWEB: 'Belajar membangun halaman web dengan HTML, CSS, dan JavaScript mulai dari struktur dasar hingga layout responsif.',
  BD: 'Mengenal konsep basis data relasional, perancangan tabel, dan penguasaan query SQL untuk mengelola data.',
  PBO: 'Dasar pemrograman berorientasi objek: class, object, inheritance, dan penerapannya dalam studi kasus aplikasi.',
  DDP: 'Pengenalan logika, algoritma, dan dasar penulisan program untuk pemula.',
  UIUX: 'Merancang antarmuka pengguna yang mudah dipakai: wireframe, prototyping, dan prinsip desain.',
  GIM: 'Dasar pengembangan gim 2D: game loop, sprite, level design, dan publikasi gim sederhana.',
  // Perhotelan
  FO: 'Prosedur penerimaan tamu, check-in/check-out, reservasi, dan pelayanan front office hotel.',
  HK: 'Pengelolaan kebersihan kamar dan area publik hotel beserta standar layanannya.',
  FBP: 'Teknik dasar mengolah makanan: food product, higiene, dan standar dapur hotel.',
  FBS: 'Teknik penyajian makanan dan minuman di restoran serta tata cara pelayanan yang baik.',
  ENGHTL: 'Penguatan bahasa Inggris untuk komunikasi pelayanan perhotelan dengan tamu.',
  PHD: 'Pengenalan industri perhotelan, struktur organisasi hotel, dan etika pelayanan.',
  // DKV
  DG: 'Menguasai aplikasi desain grafis: komposisi, warna, dan pembuatan media promosi.',
  ILUS: 'Teknik menggambar digital dengan tablet: sketsa, coloring, dan gaya ilustrasi.',
  FOTO: 'Teknik dasar fotografi: komposisi, pencahayaan, dan pengolahan foto digital.',
  TYPO: 'Pengenalan tipografi: anatomi huruf, pemilihan font, dan penerapannya dalam desain.',
  ANIM: 'Prinsip dasar animasi 2D: timeline, keyframe, dan produksi animasi pendek.',
  DMI: 'Perancangan media interaktif seperti presentasi digital, aplikasi multimedia, dan UI sederhana.',
  // MPLB
  ARSIP: 'Sistem penyimpanan dan penataan arsip perkantoran dengan metode abjad, angka, dan subjek.',
  PM: 'Praktik administrasi perkantoran modern: agenda, notulen, dan koordinasi kantor.',
  APP: 'Penggunaan aplikasi perkantoran (Word, Excel, Presentasi) untuk pekerjaan administrasi.',
  KORBIS: 'Teknik menyusun surat-menyurat bisnis resmi beserta format dan etikanya.',
  KBK: 'Etika kerja, komunikasi kantor, dan tata krama layanan bisnis.',
  LBN: 'Pengenalan layanan bisnis: customer service, pengelolaan pesanan, dan hubungan pelanggan.',
  // TJKT
  ASJ: 'Instalasi dan administrasi server: konfigurasi layanan jaringan pada sistem operasi server.',
  JD: 'Dasar-dasar jaringan komputer: topologi, perangkat jaringan, dan pengalamatan IP.',
  WAN: 'Konsep jaringan luas (WAN), teknologi konektivitas antar-lokasi, dan konfigurasinya.',
  KD: 'Proses pertukaran data antar perangkat: protokol, media transmisi, dan encoding.',
  TRB: 'Metode diagnosis dan perbaikan gangguan jaringan secara sistematis.',
  KPJ: 'Praktik konfigurasi router, switch, dan perangkat jaringan lainnya.',
  // Pemasaran
  DDPMSR: 'Konsep dasar pemasaran: kebutuhan pasar, segmentasi, dan bauran pemasaran.',
  PDM: 'Strategi promosi di media sosial dan digital: konten, iklan, dan analitik.',
  MJP: 'Teknik penjualan, komunikasi dengan pelanggan, dan manajemen target penjualan.',
  KWU: 'Menumbuhkan pola pikir wirausaha: ide bisnis, penyusunan rencana usaha, dan keuangan sederhana.',
  TPP: 'Teknik display dan penataan produk agar menarik di rak maupun etalase digital.',
  KPM: 'Perencanaan dan evaluasi komunikasi pemasaran: iklan, promosi, dan hubungan masyarakat.',
  // Umum
  MTK: 'Penguatan logika matematis: aljabar, fungsi, statistika, dan penerapannya sehari-hari.',
  BIND: 'Peningkatan kemampuan berbahasa Indonesia yang baik dan benar, sastra, dan menulis kreatif.',
  BING: 'Pengembangan keterampilan menyimak, berbicara, membaca, dan menulis dalam bahasa Inggris.',
  PKN: 'Pendidikan kewargaan: hak dan kewajiban warga negara serta sikap berdemokrasi.',
  PAI: 'Pendidikan agama dan akhlak mulia untuk membentuk karakter siswa.',
  PJOK: 'Kebugaran jasmani, olahraga, dan kesehatan untuk membangun tubuh yang sehat.',
  INF: 'Pengenalan teknologi informasi: pengolahan data, algoritma, dan dampak teknologi.',
};

const hari = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(23, 59, 0, 0);
  return d;
};

/** Nama siswa Indonesia untuk dijadikan data demo. */
const NAMA_SISWA = [
  'Rafa Arsyavin', 'Aisyah Putri Ramadhani', 'Bagas Dwi Saputra', 'Citra Ayu Lestari',
  'Dimas Arya Pratama', 'Elsa Nur Fadhilah', 'Fajar Nugraha', 'Gita Maharani',
  'Hafiz Al-Ghazali', 'Intan Permatasari', 'Joko Prasetyo', 'Kirana Melati Sari',
  'Lukman Hakim', 'Maya Anggraini', 'Naufal Rizky Ramadhan', 'Oktaviani Dwi Rahayu',
  'Putra Wibisana', 'Qonita Salsabila', 'Rangga Bimasakti', 'Sinta Dewi Anggraini',
  'Tegar Adi Nugroho', 'Umi Kalsum', 'Vino Ardiansyah', 'Wulan Sari',
  'Xena Amelia', 'Yoga Pratama', 'Zahra Aulia Putri', 'Andre Kurniawan',
  'Bunga Cahyani', 'Cahya Nur Hidayat', 'Dinda Ayu Kartika', 'Eka Saputra',
  'Fitri Handayani', 'Galih Permana', 'Hana Syifa Kamila', 'Ilham Maulana',
  'Jihan Fadhilah', 'Kevin Aditya', 'Laila Ramadhani', 'Muhammad Rizki',
  'Nabila Zahra', 'Oscar Pratama', 'Prita Wulandari', 'Reza Fahlevi',
  'Salma Nabila', 'Taufik Hidayat', 'Ulfa Mariyam', 'Viki Firmansyah',
  'Wahyu Setiawan', 'Yuni Astuti', 'Zaki Mubarok', 'Alifa Rahma',
  'Bayu Segara', 'Cindi Puspita', 'Dandi Saputra', 'Emilia Zahra',
  'Farhan Ramadhan', 'Gladis Olivia', 'Hendra Gunawan', 'Ika Puspasari',
];

/** Nama guru Indonesia. */
const NAMA_GURU = [
  'Irmanyah Putra', 'Siti Nurhaliza', 'Bambang Wijaya', 'Dewi Kartika',
  'Ahmad Fauzi', 'Rina Marlina', 'Doni Prakoso', 'Sri Wahyuni',
  'Erik Susanto', 'Fitriani Amin', 'Gunawan Saputra', 'Hesti Purwani',
  'Indra Kusuma', 'Juli Astuti', 'Krisna Adi', 'Lestari Ningrum',
  'Mardiyanto', 'Nia Ramadhani', 'Oki Setiawan', 'Puji Lestari',
];

const pwGuru = (i: number) => `guru${String(i + 1).padStart(2, '0')}`;

/**
 * Jurusan beserta mapel kejuruan khas SMK. Mapel umum (MTK, B. Indonesia,
 * B. Inggris, PPKn, PAI, PJOK, Informatika) diampu guru umum untuk semua kelas.
 */
const JURUSAN: { major: string; nama: string; mapel: [string, string][] }[] = [
  {
    major: 'PPLG', nama: 'Pengembangan Perangkat Lunak dan Gim',
    mapel: [
      ['Pemrograman Web', 'PWEB'], ['Basis Data', 'BD'],
      ['Pemrograman Berorientasi Objek', 'PBO'], ['Dasar-Dasar Pemrograman', 'DDP'],
      ['Desain Antarmuka Pengguna', 'UIUX'], ['Pengembangan Gim 2D', 'GIM'],
    ],
  },
  {
    major: 'Perhotelan', nama: 'Perhotelan',
    mapel: [
      ['Front Office', 'FO'], ['Housekeeping', 'HK'],
      ['Food & Beverage Product', 'FBP'], ['Food & Beverage Service', 'FBS'],
      ['Bahasa Inggris Perhotelan', 'ENGHTL'], ['Perhotelan Dasar', 'PHD'],
    ],
  },
  {
    major: 'DKV', nama: 'Desain Komunikasi Visual',
    mapel: [
      ['Desain Grafika', 'DG'], ['Ilustrasi Digital', 'ILUS'],
      ['Fotografi Digital', 'FOTO'], ['Tipografi', 'TYPO'],
      ['Animasi 2D', 'ANIM'], ['Desain Media Interaktif', 'DMI'],
    ],
  },
  {
    major: 'MPLB', nama: 'Manajemen Perkantoran dan Layanan Bisnis',
    mapel: [
      ['Kearsipan', 'ARSIP'], ['Perkantoran Modern', 'PM'],
      ['Aplikasi Perkantoran', 'APP'], ['Korespondensi Bisnis', 'KORBIS'],
      ['Kebijaksanaan Perkantoran', 'KBK'], ['Layanan Bisnis', 'LBN'],
    ],
  },
  {
    major: 'TJKT', nama: 'Teknik Jaringan Komputer dan Telekomunikasi',
    mapel: [
      ['Administrasi Sistem Jaringan', 'ASJ'], ['Jaringan Dasar', 'JD'],
      ['Teknologi Jaringan Berbasis Luas (WAN)', 'WAN'], ['Komunikasi Data', 'KD'],
      ['Troubleshooting Jaringan', 'TRB'], ['Konfigurasi Perangkat Jaringan', 'KPJ'],
    ],
  },
  {
    major: 'Pemasaran', nama: 'Pemasaran',
    mapel: [
      ['Dasar-Dasar Pemasaran', 'DDPMSR'], ['Pemasaran Digital', 'PDM'],
      ['Manajemen Penjualan', 'MJP'], ['Kewirausahaan', 'KWU'],
      ['Penataan Produk', 'TPP'], ['Komunikasi Pemasaran', 'KPM'],
    ],
  },
];

/** Mapel umum kurikulum SMK. */
const MAPEL_UM: [string, string][] = [
  ['Matematika', 'MTK'],
  ['Bahasa Indonesia', 'BIND'],
  ['Bahasa Inggris', 'BING'],
  ['PPKn', 'PKN'],
  ['Pendidikan Agama Islam', 'PAI'],
  ['PJOK', 'PJOK'],
  ['Informatika', 'INF'],
];

export async function seed() {
  await connectDB();

  // Reset seluruh data demo supaya seed bisa dijalankan berulang
  await Promise.all([
    User.deleteMany({}),
    Class.deleteMany({}),
    Subject.deleteMany({}),
    Material.deleteMany({}),
    Assignment.deleteMany({}),
    Quiz.deleteMany({}),
    Grade.deleteMany({}),
    Announcement.deleteMany({}),
    Submission.deleteMany({}),
    QuizAttempt.deleteMany({}),
  ]);

  // --- Akun dasar ---
  const [admin, kurikulum, kepsek] = await User.create([
    { name: 'Administrator', email: 'admin@gmail.com', password: await hashPassword('admin123'), role: 'admin' },
    { name: 'Tim Kurikulum', email: 'kurikulum@gmail.com', password: await hashPassword('kurikulum123'), role: 'kurikulum' },
    { name: 'Kepala Sekolah', email: 'kepsek@gmail.com', password: await hashPassword('kepsek123'), role: 'kepsek' },
  ]);

  // --- Guru: 20 guru. Guru #0 = akun demo utama (guru@gmail.com / guru123).
  // Guru pertama tiap mapel diampu bergiliran dari daftar guru.
  const gurus = [];
  for (let i = 0; i < NAMA_GURU.length; i++) {
    gurus.push(await User.create({
      name: NAMA_GURU[i],
      email: i === 0 ? 'guru@gmail.com' : `guru${i + 1}@gmail.com`,
      password: await hashPassword(i === 0 ? 'guru123' : pwGuru(i)),
      role: 'guru',
      nip: `1980${String((i % 12) + 1).padStart(2, '0')}${String((i % 28) + 1).padStart(2, '0')}2026${String(i + 1).padStart(2, '0')}`,
      phone: `0812${String(30000000 + i * 123457).slice(0, 8)}`,
    }));
  }

  // --- Kelas: tiap jurusan punya kelas X dan XI → 12 kelas ---
  const kelasByMajor: Record<string, any[]> = {};
  const semuaKelas: any[] = [];
  for (const j of JURUSAN) {
    kelasByMajor[j.major] = [];
    for (const level of ['10', '11']) {
      const k = await Class.create({
        name: `${level === '10' ? 'X' : 'XI'} ${j.major} 1`,
        level,
        major: j.major,
        academicYear: '2026/2027',
        // Wali kelas: guru yang sama mengampu agar terlihat konsisten (bukan guru demo #0)
        homeroomTeacherId: gurus[(semuaKelas.length + 1) % gurus.length]._id,
      });
      kelasByMajor[j.major].push(k);
      semuaKelas.push(k);
    }
  }

  // Setiap kelas punya daftar guru pengampu (diisi setelah mapel dibuat, lihat bawah).
  const kelasTeacherIds = new Map<string, Set<any>>();
  for (const k of semuaKelas) kelasTeacherIds.set(String(k._id), new Set());

  // --- Mata pelajaran: mapel umum + mapel kejuruan per jurusan ---
  // Guru pengampu: setiap mapel dapat 1 guru pengampu (bergiliran).
  const subjectMap = new Map<string, any>();
  let guruIdx = 1; // guru 0 tidak dipakai biar demo guru tetap terlihat "memegang" banyak mapel

  for (const [nama, kode] of MAPEL_UM) {
    const s = await Subject.create({
      name: nama, code: kode, description: DESKRIPSI_MAPEL[kode] ?? '',
      teacherIds: [gurus[guruIdx % gurus.length]._id],
      classIds: semuaKelas.map(k => k._id),
    });
    // Mapel umum diajar di semua kelas → catat guru pengampunya untuk semua kelas
    for (const k of semuaKelas) kelasTeacherIds.get(String(k._id))!.add(gurus[guruIdx % gurus.length]._id);
    subjectMap.set(kode, s);
    guruIdx++;
  }

  for (const j of JURUSAN) {
    for (const [nama, kode] of j.mapel) {
      const s = await Subject.create({
        name: nama, code: kode, description: DESKRIPSI_MAPEL[kode] ?? '',
        teacherIds: [gurus[guruIdx % gurus.length]._id],
        classIds: kelasByMajor[j.major].map(k => k._id),
      });
      // Catat guru pengampu untuk tiap kelas yang diampu mapel ini
      for (const cid of kelasByMajor[j.major]) kelasTeacherIds.get(String(cid._id))!.add(gurus[guruIdx % gurus.length]._id);
      subjectMap.set(kode, s);
      guruIdx++;
    }
  }

  // Mapel demo tambahan untuk guru utama (guru@gmail.com) di PPLG X
  const kelasDemo = kelasByMajor['PPLG'][0];
  const pweb = subjectMap.get('PWEB');
  const bd = subjectMap.get('BD');
  // Pastikan guru demo mengampu PWEB & BD di kelas demo
  await Subject.findByIdAndUpdate(pweb._id, { $addToSet: { teacherIds: gurus[0]._id } });
  await Subject.findByIdAndUpdate(bd._id, { $addToSet: { teacherIds: gurus[0]._id } });
  kelasTeacherIds.get(String(kelasDemo._id))!.add(gurus[0]._id);

  // Simpan daftar guru pengampu ke setiap kelas supaya halaman Kelas tidak kosong
  for (const k of semuaKelas) {
    await Class.findByIdAndUpdate(k._id, { teacherIds: Array.from(kelasTeacherIds.get(String(k._id)) ?? []) });
  }

  // --- Siswa: 60 siswa, dibagi merata ke 12 kelas (5 siswa per kelas) ---
  // Siswa pertama = akun demo utama (siswa@gmail.com / siswa123, X PPLG 1).
  const siswaList: any[] = [];
  for (let i = 0; i < NAMA_SISWA.length; i++) {
    const kelas = semuaKelas[i % semuaKelas.length];
    siswaList.push(await User.create({
      name: NAMA_SISWA[i],
      email: i === 0 ? 'siswa@gmail.com' : `siswa${i + 1}@gmail.com`,
      password: await hashPassword(i === 0 ? 'siswa123' : `siswa${String(i + 1).padStart(2, '0')}`),
      role: 'siswa',
      nis: `${kelas.level === '10' ? '10' : '11'}2026${String((i % 12) + 1).padStart(3, '0')}${String(i + 1).padStart(2, '0')}`,
      classId: kelas._id,
    }));
  }

  const siswa = siswaList[0];

  // --- Materi: beberapa materi per jurusan, ditulis guru pengampu mapel tsb ---
  const MATERI: Record<string, { title: string; desc: string; link: string }[]> = {
    PWEB: [
      { title: 'HTML Dasar: Struktur Halaman Web', desc: 'Pengenalan tag HTML, elemen head dan body, serta membuat halaman web pertama.', link: 'https://developer.mozilla.org/id/docs/Web/HTML' },
      { title: 'CSS Dasar: Layout dengan Flexbox', desc: 'Mengatur tata letak halaman memakai display flex, justify-content, dan align-items.', link: 'https://developer.mozilla.org/id/docs/Web/CSS/CSS_flexible_box_layout' },
    ],
    BD: [
      { title: 'Pengenalan Basis Data Relasional', desc: 'Konsep tabel, primary key, foreign key, serta contoh relasi antar tabel.', link: 'https://www.w3schools.com/sql_intro.asp' },
    ],
    ASJ: [
      { title: 'Instalasi Debian Server', desc: 'Langkah instalasi Linux Debian sebagai server jaringan, mulai partisi hingga konfigurasi IP.', link: 'https://wiki.debian.org' },
    ],
    DG: [
      { title: 'Mengenal Tools Adobe Illustrator', desc: 'Perkenalan workspace, pen tool, dan teknik vector dasar untuk desain grafis.', link: 'https://helpx.adobe.com/illustrator' },
    ],
    FO: [
      { title: 'Prosedur Check-in Tamu Hotel', desc: 'Alur penerimaan tamu, verifikasi identitas, dan pemberian kunci kamar.', link: 'https://www.hospitalitynet.org' },
    ],
    ARSIP: [
      { title: 'Sistem Penomoran dan Kearsipan', desc: 'Metode abjad, angka, dan subjek dalam penataan arsip perkantoran.', link: 'https://anri.go.id' },
    ],
    PDM: [
      { title: 'Strategi Pemasaran di Media Sosial', desc: 'Memilih platform, menyusun konten kalender, dan mengukur engagement.', link: 'https://business.instagram.com' },
    ],
  };

  const materialDocs: any[] = [];
  for (const [kode, list] of Object.entries(MATERI)) {
    const subj = subjectMap.get(kode);
    if (!subj) continue;
    for (const m of list) {
      materialDocs.push({
        title: m.title, description: m.desc, link: m.link,
        teacherId: subj.teacherIds[0], subjectId: subj._id,
        classIds: subj.classIds,
      });
    }
  }
  // Materi tambahan guru demo di kelas demo
  materialDocs.push({
    title: 'JavaScript Dasar: Variabel & Fungsi',
    description: 'Mengenal let/const, tipe data primitif, dan membuat function untuk logika sederhana.',
    link: 'https://developer.mozilla.org/id/docs/Web/JavaScript/Guide',
    teacherId: gurus[0]._id, subjectId: pweb._id, classIds: [kelasDemo._id],
  });
  materialDocs.push({
    title: 'Operasi Matriks',
    description: 'Penjumlahan, perkalian, dan transpose matriks beserta contoh soal.',
    link: 'https://www.khanacademy.org/math/precalculus',
    teacherId: subjectMap.get('MTK').teacherIds[0], subjectId: subjectMap.get('MTK')._id, classIds: [kelasDemo._id],
  });
  await Material.create(materialDocs);

  // --- Tugas & proyek ---
  const tugasDocs = [
    {
      title: 'Tugas 1: Membuat Halaman Profil HTML',
      description: 'Buat halaman profil sederhana memakai HTML lengkap dengan foto, biodata, dan tautan.',
      dueDate: hari(5), teacherId: gurus[0]._id, subjectId: pweb._id, classIds: [kelasDemo._id],
      attachmentUrl: 'https://classroom.google.com',
    },
    {
      title: 'Proyek 1: Website Portofolio',
      description: 'Bangun website portofolio 1 halaman memakai HTML + CSS Flexbox. Kumpulkan dalam bentuk link.',
      dueDate: hari(12), teacherId: gurus[0]._id, subjectId: pweb._id, classIds: [kelasDemo._id],
    },
    {
      title: 'Tugas 2: Query SELECT & WHERE',
      description: 'Kerjakan 10 soal query pada database sekolah yang sudah disediakan guru.',
      dueDate: hari(3), teacherId: gurus[0]._id, subjectId: bd._id, classIds: [kelasDemo._id],
    },
    {
      title: 'Praktik: Konfigurasi IP Address & Subnetting',
      description: 'Konfigurasikan IP statis pada PC lab dan hitung subnet sesuai soal yang diberikan.',
      dueDate: hari(6), teacherId: subjectMap.get('JD').teacherIds[0], subjectId: subjectMap.get('JD')._id,
      classIds: kelasByMajor['TJKT'],
    },
    {
      title: 'Proyek: Desain Poster Event Sekolah',
      description: 'Buat poster A3 untuk event sekolah memakai Illustrator/Photoshop, kumpulkan format PNG + vector.',
      dueDate: hari(9), teacherId: subjectMap.get('DG').teacherIds[0], subjectId: subjectMap.get('DG')._id,
      classIds: kelasByMajor['DKV'],
    },
    {
      title: 'Roleplay: Simulasi Check-in Front Office',
      description: 'Praktik langsung prosedur check-in dengan pasangan. Dinilai dari sikap, ketepatan, dan keramahan.',
      dueDate: hari(8), teacherId: subjectMap.get('FO').teacherIds[0], subjectId: subjectMap.get('FO')._id,
      classIds: kelasByMajor['Perhotelan'],
    },
    {
      title: 'Tugas: Menyusun Arsip Tata Usaha',
      description: 'Susun arsip surat masuk dengan metode abjad sesuai pedoman yang dibagikan guru.',
      dueDate: hari(7), teacherId: subjectMap.get('ARSIP').teacherIds[0], subjectId: subjectMap.get('ARSIP')._id,
      classIds: kelasByMajor['MPLB'],
    },
    {
      title: 'Proyek: Rencana Konten Pemasaran Digital',
      description: 'Susun konten kalender 2 pekan untuk sebuah produk UMKM beserta mockup postingannya.',
      dueDate: hari(10), teacherId: subjectMap.get('PDM').teacherIds[0], subjectId: subjectMap.get('PDM')._id,
      classIds: kelasByMajor['Pemasaran'],
    },
    {
      title: 'Latihan: Operasi Matriks',
      description: 'Selesaikan 15 soal penjumlahan dan perkalian matriks pada buku latihan.',
      dueDate: hari(7), teacherId: subjectMap.get('MTK').teacherIds[0], subjectId: subjectMap.get('MTK')._id,
      classIds: [kelasDemo._id],
    },
  ];
  const tugasList = await Assignment.create(tugasDocs);
  const tugasHtml = tugasList[0];
  const tugasSql = tugasList[2];

  // --- Quiz & ujian ---
  await Quiz.create([
    {
      title: 'Quiz 1: Dasar HTML', description: '10 soal pilihan ganda seputar tag dan struktur HTML.',
      type: 'quiz', teacherId: gurus[0]._id, subjectId: pweb._id, classIds: [kelasDemo._id],
      duration: 20, published: true,
      questions: [
        { question: 'Tag HTML untuk membuat judul terbesar adalah?', options: ['<h1>', '<head>', '<big>', '<title>'], answer: 0, points: 10 },
        { question: 'Atribut untuk menyisipkan alamat gambar adalah?', options: ['href', 'src', 'link', 'url'], answer: 1, points: 10 },
        { question: 'Tag untuk membuat tautan adalah?', options: ['<link>', '<a>', '<url>', '<ref>'], answer: 1, points: 10 },
      ],
    },
    {
      title: 'Quiz 2: Dasar CSS', description: 'Soal seputar selector dan properti CSS umum.',
      type: 'quiz', teacherId: gurus[0]._id, subjectId: pweb._id, classIds: [kelasDemo._id],
      duration: 20, published: true,
      questions: [
        { question: 'Properti untuk mengubah warna teks adalah?', options: ['color', 'background-color', 'font-style', 'text-align'], answer: 0, points: 10 },
        { question: 'Selector id pada CSS diawali dengan?', options: ['.', '#', '@', '*'], answer: 1, points: 10 },
      ],
    },
    {
      title: 'Ujian Tengah Semester: Basis Data', description: 'Ujian tertulis daring materi tabel, relasi, dan query dasar.',
      type: 'ujian', teacherId: gurus[0]._id, subjectId: bd._id, classIds: [kelasDemo._id],
      duration: 60, published: true,
      questions: [
        { question: 'Perintah untuk menampilkan seluruh data pada tabel adalah?', options: ['SELECT * FROM tabel', 'SHOW tabel', 'GET tabel', 'OPEN tabel'], answer: 0, points: 20 },
        { question: 'Primary key berfungsi untuk?', options: ['Menghapus baris', 'Menjamin nilai unik tiap baris', 'Mengurutkan data', 'Menyimpan gambar'], answer: 1, points: 20 },
      ],
    },
    {
      title: 'Quiz: Subnetting Dasar', description: 'Soal perhitungan subnet mask dan host.',
      type: 'quiz', teacherId: subjectMap.get('JD').teacherIds[0], subjectId: subjectMap.get('JD')._id,
      classIds: kelasByMajor['TJKT'], duration: 30, published: true,
      questions: [
        { question: 'Berapa jumlah host pada subnet /24?', options: ['254', '256', '128', '512'], answer: 0, points: 10 },
        { question: 'Subnet mask dari /26 adalah?', options: ['255.255.255.192', '255.255.255.0', '255.255.0.0', '255.255.255.224'], answer: 0, points: 10 },
      ],
    },
  ]);

  // --- Nilai: tiap siswa mendapat nilai untuk 3-5 mapel kelasnya ---
  const nilai = (assignment: number, quiz: number, exam: number) => ({
    assignment, quiz, exam,
    final: Math.round(assignment * 0.3 + quiz * 0.3 + exam * 0.4),
  });
  const gradeDocs: any[] = [];
  for (const s of siswaList) {
    const kelas = semuaKelas.find(k => String(k._id) === String(s.classId))!;
    const subjKelas = [...subjectMap.values()].filter(x =>
      x.classIds.some((c: any) => String(c) === String(kelas._id)),
    ).slice(0, 5);
    for (const subj of subjKelas) {
      gradeDocs.push({
        studentId: s._id, subjectId: subj._id, classId: kelas._id,
        teacherId: subj.teacherIds[0],
        ...nilai(70 + Math.floor(Math.random() * 31), 65 + Math.floor(Math.random() * 36), 60 + Math.floor(Math.random() * 41)),
      });
    }
  }
  // Nilai pasti bagus untuk siswa demo
  await Grade.create(gradeDocs);
  await Grade.updateOne(
    { studentId: siswa._id, subjectId: pweb._id },
    { $set: { ...nilai(88, 90, 85), final: Math.round(88 * 0.3 + 90 * 0.3 + 85 * 0.4) } },
  );
  await Grade.updateOne(
    { studentId: siswa._id, subjectId: bd._id },
    { $set: { ...nilai(80, 85, 78), final: Math.round(80 * 0.3 + 85 * 0.3 + 78 * 0.4) } },
  );

  // --- Pengumuman ---
  await Announcement.create([
    {
      title: 'Jadwal Ujian Tengah Semester',
      content: 'UTS dimulai Senin pekan depan. Pastikan semua tugas sudah dikumpulkan sebelum Jumat.',
      authorId: gurus[0]._id,
      targetRoles: ['siswa', 'guru', 'kurikulum', 'kepsek'],
      classIds: semuaKelas.map(k => k._id),
    },
    {
      title: 'Pengumpulan Proyek Website Portofolio',
      content: 'Proyek dikumpulkan dalam bentuk link website, bukan file. Pastikan website dapat diakses publik.',
      authorId: gurus[0]._id, targetRoles: ['siswa'], classIds: [kelasDemo._id],
    },
    {
      title: 'Pemeliharaan Server Laboratorium',
      content: 'Lab komputer akan ditutup Sabtu pukul 08.00–12.00 untuk pemeliharaan rutin.',
      authorId: admin._id, targetRoles: ['siswa', 'guru'],
    },
    {
      title: 'Pekan Industry Class (Kelas Industri)',
      content: 'Seluruh siswa kelas XI mengikuti kelas industri bersama praktisi, cek jadwal di ruang kurikulum.',
      authorId: kurikulum._id, targetRoles: ['siswa', 'guru'],
    },
    {
      title: 'Laporan Hasil Supervisi Pembelajaran',
      content: 'Terima kasih atas kerja keras seluruh guru. Laporan supervisi dapat diambil di ruang kepala sekolah.',
      authorId: kepsek._id, targetRoles: ['guru', 'kurikulum'],
    },
  ]);

  // --- Pengumpulan tugas & percobaan quiz (supaya dashboard guru juga berisi) ---
  const submissionDocs: any[] = [];
  for (const s of siswaList.slice(0, 12)) {
    submissionDocs.push({
      assignmentId: tugasHtml._id, studentId: s._id,
      answerText: 'Halaman profil HTML sudah saya buat dan unggah ke Google Classroom.',
      fileUrl: 'https://classroom.google.com',
      score: 70 + Math.floor(Math.random() * 25),
      feedback: 'Struktur HTML rapi. Tambahkan atribut alt pada gambar.',
      submittedAt: hari(-Math.floor(Math.random() * 5) - 1),
    });
  }
  submissionDocs.push({
    assignmentId: tugasSql._id, studentId: siswa._id,
    answerText: 'Query SELECT dan WHERE sudah dikerjakan di lab, lampiran berupa screenshot.',
    fileUrl: 'https://drive.google.com', score: 80,
    feedback: 'Query benar, perhatikan penggunaan alias.',
    submittedAt: hari(-1),
  });
  await Submission.create(submissionDocs);

  const quizPertama = await Quiz.findOne({ title: 'Quiz 1: Dasar HTML' });
  await QuizAttempt.create(
    siswaList.slice(0, 8).map((s, i) => ({
      quizId: quizPertama!._id, studentId: s._id,
      answers: [0, 1, 1], score: 66 + i * 4, submittedAt: hari(-(i + 1)),
    })),
  );

  console.log('Seed selesai.');
  console.log('Akun dasar: admin@guru/siswa/kurikulum/kepsek @gmail.com (admin123/guru123/siswa123/kurikulum123/kepsek123)');
  console.log(`Guru: ${await User.countDocuments({ role: 'guru' })} — login guru lain: guru2@gmail.com / guru02 dst.`);
  console.log(`Siswa: ${await User.countDocuments({ role: 'siswa' })} — login siswa lain: siswa2@gmail.com / siswa02 dst.`);
  console.log(`Kelas: ${await Class.countDocuments()}, Mapel: ${await Subject.countDocuments()}, Materi: ${await Material.countDocuments()}, Tugas: ${await Assignment.countDocuments()}, Quiz: ${await Quiz.countDocuments()}, Nilai: ${await Grade.countDocuments()}.`);
}

// Jalankan seeding hanya kalau file ini dieksekusi langsung (npm run seed),
// bukan saat di-import oleh script lain (mis. scripts/dev.ts).
const isDirectRun = process.argv[1]?.replace(/\\/g, '/').includes('scripts/seed');
if (isDirectRun) {
  seed().then(() => process.exit(0)).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
