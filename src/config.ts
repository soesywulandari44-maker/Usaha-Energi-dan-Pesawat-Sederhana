export interface LabRecord {
  aktivitas: number;
  label: string;
  massa: number;
  ketinggian: number;
  waktu: number;
  ep: number;
  ek: number;
  em: number;
  daya: number;
}

export const MASCOT_PHOTO_SRC =
  '/assets/aistudio/Gemini_Generated_Image_kqvz4dkqvz4dkqvz_d992aec2.jfif';

export const BGM_AUDIO_SRC =
  '/assets/aistudio/Shakira_-_Waka_Waka__This_Time_For_Africa___Karaoke_Version__7e7bf3c1.mp3';

export const APP_CONFIG = {
  sekolah: 'SMP Negeri 10 Jember',
  jenjang: 'SMP · Kelas 8 · Fase D',
  mapel: 'Ilmu Pengetahuan Alam (IPA)',
  topik: 'Usaha, Energi, dan Pesawat Sederhana',
  durasi: '3 JP (±120 menit)',
  storageKey: 'lkpd_ipa8_usaha_energi_smpn10jember_v2',
  tujuanPembelajaran: [
    '1. Menjelaskan konsep Usaha dan Daya serta menganalisis variabel-variabel yang memengaruhinya melalui percobaan.',
    '2. Mengidentifikasi jenis energi (kinetik dan potensial), menjelaskan hubungan usaha-energi, serta menyajikan informasi sumber energi terbarukan.',
    '3. Menjelaskan manfaat dan cara kerja berbagai pesawat sederhana serta memilih pesawat sederhana yang tepat untuk menyelesaikan masalah.',
  ],
  fisika: {
    g: 10,
    slider: {
      aktivitas: { min: 0, max: 10, step: 0.5, defaultVal: 4, unit: 'm/s' },
      massa: { min: 10, max: 80, step: 5, defaultVal: 30, unit: 'kg' },
      ketinggian: { min: 0, max: 12, step: 1, defaultVal: 4, unit: 'm' },
      waktu: { min: 2, max: 20, step: 1, defaultVal: 5, unit: 's' },
    },
    asumsiSimulasi: [
      'Percepatan gravitasi bumi dibulatkan menjadi g = 10 m/s² (sesuai standar buku teks IPA SMP Kelas 8).',
      'Pada mode Uji Luncuran ideal, gaya gesek udara dan roda lintasan diabaikan sehingga Energi Mekanik (Em = Ep + Ek) bernilai tetap.',
      'Usaha total (W) dihitung dari perubahan energi mekanik sejak keadaan diam di dasar lintasan (W = Ep + Ek), dan Daya (P) = W / t.',
    ],
  },
  stages: [
    {
      id: 0,
      short: 'Identitas',
      title: 'Pembuka & Identitas Siswa',
      badge: 'Mekanik Terdaftar',
      hint: 'Selamat datang di Bengkel Sains SMP Negeri 10 Jember! Isi nama, kelas, dan nomor absenmu untuk menerima kartu tugas resmi.',
    },
    {
      id: 1,
      short: 'Misi 1',
      title: 'Temukan Masalah',
      badge: 'Pengamat Jitu',
      hint: 'Perhatikan pekerja kebun kopi di lereng Argopuro Jember! Mengapa mendorong karung yang macet tidak menghasilkan usaha fisika, sedangkan memakai papan miring terasa lebih ringan?',
    },
    {
      id: 2,
      short: 'Misi 2',
      title: 'Pelajari Konsep',
      badge: 'Pembelajar Tangguh',
      hint: 'Pelajari 4 kartu konsep penting: Usaha-Daya, Energi Kinetik-Potensial, Energi Terbarukan, dan Pesawat Sederhana, lalu selesaikan latihan pasangkan & mini-kuis!',
    },
    {
      id: 3,
      short: 'Misi 3',
      title: 'Lab Maya Aktivitas',
      badge: 'Peneliti Lab Maya',
      hint: 'Geser Slider Aktivitas, Massa, Ketinggian, dan Waktu untuk mengamati perubahan Ep, Ek, Em, dan Daya. Rekam minimal 3 Data Simulasi ke tabel!',
    },
    {
      id: 4,
      short: 'Misi 4',
      title: 'Olah Data',
      badge: 'Analis Data Sains',
      hint: 'Periksa grafik otomatis dari percobaanmu di Misi 3. Uji satu hitungan numerasi lalu tuliskan pola hubungan antarvariabel yang kamu temukan.',
    },
    {
      id: 5,
      short: 'Misi 5',
      title: 'Rancang Solusi',
      badge: 'Perancang Rekayasa',
      hint: 'Tantangan Bengkel Jember: Naikkan karung kopi 60 kg (600 N) setinggi 1,5 m dengan tenaga pekerja maksimal 200 N! Pilih pesawat sederhana yang tepat.',
    },
    {
      id: 6,
      short: 'Misi 6',
      title: 'Simpulkan',
      badge: 'Penyimpul Cerdas',
      hint: 'Bandingkan dugaan awalmu di Misi 1 dengan data Lab Maya, kaitkan dengan kehidupan sehari-hari di Jember, dan lakukan refleksi.',
    },
    {
      id: 7,
      short: 'Misi 7',
      title: 'Evaluasi Akhir',
      badge: 'Master Mekanika',
      hint: 'Selesaikan 5 soal evaluasi dengan teliti. Baca pembahasan ilmiah setelah selesai untuk memperkuat pemahamanmu!',
    },
    {
      id: 8,
      short: 'Rekap PDF',
      title: 'Rekap, Lencana & Unduh PDF',
      badge: 'Ahli Mekanik Utama',
      hint: 'Luar biasa! Periksa perolehan lencana dan level mekanikmu, lalu unduh laporan LKPD lengkap dalam format PDF.',
    },
  ],
  misi2Matching: [
    {
      id: 'm1',
      prompt: 'Mendorong gerobak kopi sejauh 8 meter dengan gaya 50 N',
      answer: 'Usaha (W = F x s)',
    },
    {
      id: 'm2',
      prompt: 'Energi yang dimiliki gerobak saat melaju kencang di jalan datar',
      answer: 'Energi Kinetik (Ek)',
    },
    {
      id: 'm3',
      prompt: 'Energi karung kopi yang berada di rak gudang setinggi 3 meter',
      answer: 'Energi Potensial (Ep)',
    },
    {
      id: 'm4',
      prompt: 'Papan miring untuk menaikkan peti kopi ke bak truk agar gaya lebih ringan',
      answer: 'Pesawat Sederhana (Bidang Miring)',
    },
    {
      id: 'm5',
      prompt: 'Pembangkit listrik tenaga air aliran sungai di lereng Gunung Argopuro',
      answer: 'Energi Terbarukan (Mikrohidro)',
    },
  ],
  misi2Quiz: [
    {
      id: 'q2_1',
      question:
        'Budi mendorong lemari besi di gudang sekuat tenaga dengan gaya 300 N selama 1 menit, tetapi lemari sama sekali tidak bergeser (s = 0 m). Berapakah usaha fisika yang dilakukan Budi?',
      options: ['300 Joule', '18.000 Joule', '0 Joule', '5 Joule'],
      correctIndex: 2,
      hint1: 'Ingat rumus Usaha dalam IPA: W = F × s.',
      hint2: 'Jika perpindahan (s) bernilai 0 meter, maka hasil kali F × 0 pasti nol!',
      explanation:
        'Dalam fisika, Usaha (W) = Gaya (F) × Perpindahan (s). Karena lemari tidak berpindah (s = 0 m), maka W = 300 N × 0 m = 0 Joule.',
    },
    {
      id: 'q2_2',
      question:
        'Jika kecepatan gerak gerobak kopi dilipatgandakan menjadi 2 kali semula pada massa yang sama, maka Energi Kinetiknya menjadi ...',
      options: ['Tetap sama', '2 kali lebih besar', '4 kali lebih besar', 'Setengah kali semula'],
      correctIndex: 2,
      hint1: 'Perhatikan pangkat pada rumus Energi Kinetik: Ek = ½ × m × v².',
      hint2: 'Kecepatan (v) dikuadratkan! Jika v menjadi 2v, hitunglah (2)².',
      explanation:
        'Karena Ek sebanding dengan kuadrat kecepatan (v²), ketika v menjadi 2 kali lipat, maka (2)² = 4 kali lebih besar.',
    },
  ],
  misi7Evaluasi: [
    {
      id: 'ev1',
      question:
        '1. Pak Tono mendorong gerobak berisi biji kopi dengan gaya konstan 120 N sehingga gerobak berpindah sejauh 10 meter dalam waktu 20 sekon. Berapakah Usaha (W) dan Daya (P) yang dihasilkan Pak Tono?',
      options: [
        'W = 1.200 J dan P = 60 W',
        'W = 120 J dan P = 6 W',
        'W = 1.200 J dan P = 24.000 W',
        'W = 240 J dan P = 12 W',
      ],
      correctIndex: 0,
      hint1: 'Hitung Usaha lebih dulu dengan W = F × s.',
      hint2: 'Setelah mendapat W = 1.200 J, bagi dengan waktu t = 20 s untuk memperoleh Daya (P = W / t).',
      explanation:
        'Usaha W = F × s = 120 N × 10 m = 1.200 Joule. Daya P = W / t = 1.200 J / 20 s = 60 Watt.',
    },
    {
      id: 'ev2',
      question:
        '2. Dua benda bermassa sama (20 kg) berada pada kondisi berbeda: Benda A diam di ketinggian 6 m, sedangkan Benda B bergerak di tanah (h = 0 m) dengan kecepatan 10 m/s (g = 10 m/s²). Manakah pernyataan yang benar?',
      options: [
        'Energi potensial A (1.200 J) lebih besar daripada energi kinetik B (1.000 J)',
        'Energi potensial A (120 J) lebih kecil daripada energi kinetik B (1.000 J)',
        'Energi potensial A sama besar dengan energi kinetik B',
        'Benda A dan B sama-sama tidak memiliki energi mekanik',
      ],
      correctIndex: 0,
      hint1: 'Gunakan Ep = m × g × h untuk benda A, dan Ek = ½ × m × v² untuk benda B.',
      hint2: 'Ep(A) = 20 × 10 × 6 = 1.200 J; Ek(B) = 0,5 × 20 × 10² = 1.000 J.',
      explanation:
        'Ep(A) = 20 kg × 10 m/s² × 6 m = 1.200 J. Ek(B) = ½ × 20 kg × (10 m/s)² = 1.000 J. Jadi Ep(A) lebih besar daripada Ek(B).',
    },
    {
      id: 'ev3',
      question:
        '3. Sebuah karung kopi meluncur turun tanpa gesekan dari atas papan miring setinggi 5 m. Perubahan energi utama yang terjadi selama karung meluncur ke bawah adalah ...',
      options: [
        'Energi kinetik berubah menjadi energi potensial hingga habis',
        'Energi potensial berkurang dan berubah menjadi energi kinetik, sementara energi mekanik tetap',
        'Energi mekanik hilang seluruhnya saat mencapai dasar',
        'Energi listrik berubah menjadi energi kimia',
      ],
      correctIndex: 1,
      hint1: 'Saat meluncur ke bawah, ketinggian (h) berkurang sedangkan kecepatan (v) bertambah.',
      hint2: 'Ingat Hukum Kekekalan Energi Mekanik: Em = Ep + Ek selalu tetap (bila gesekan diabaikan).',
      explanation:
        'Saat turun, ketinggian berkurang sehingga Ep menurun dan berubah menjadi Ek (kecepatan bertambah). Jumlah Em = Ep + Ek tetap konstan.',
    },
    {
      id: 'ev4',
      question:
        '4. Daerah lereng Gunung Argopuro di Jember memiliki aliran sungai deras dan limbah kulit kopi melimpah. Sumber energi terbarukan lokal yang paling sesuai dikembangkan untuk listrik warga adalah ...',
      options: [
        'Batu bara dan solar',
        'PLTMH (Mikrohidro) dari aliran sungai dan biomassa kulit kopi',
        'Bahan bakar minyak tanah dan gas elpiji',
        'Energi nuklir skala besar',
      ],
      correctIndex: 1,
      hint1: 'Pilih sumber energi yang dapat diperbarui secara alami dan sesuai potensi lokal Jember.',
      hint2: 'Aliran sungai menggerakkan turbin mikrohidro (PLTMH), sedangkan limbah kulit kopi merupakan biomassa.',
      explanation:
        'Mikrohidro (energi air) dan biomassa (limbah organik kulit kopi) adalah sumber energi terbarukan yang ramah lingkungan dan sesuai potensi alam Jember.',
    },
    {
      id: 'ev5',
      question:
        '5. Untuk menaikkan peti bermassa 40 kg (berat w = 400 N) ke truk setinggi 1,5 m, pekerja memakai papan bidang miring licin sepanjang 4,5 m. Berapakah gaya dorong (kuasa) minimal yang dibutuhkan dan keuntungan mekanisnya?',
      options: [
        'KM = 3 dan Gaya dorong = 133,3 N (Usaha tetap 600 J)',
        'KM = 3 dan Gaya dorong = 1.200 N (Usaha berkurang)',
        'KM = 1,5 dan Gaya dorong = 200 N',
        'KM = 4,5 dan Gaya dorong = 88,9 N',
      ],
      correctIndex: 0,
      hint1: 'Keuntungan Mekanis bidang miring adalah KM = panjang lintasan (s) / tinggi (h).',
      hint2: 'KM = 4,5 / 1,5 = 3. Gaya kuasa Fk = w / KM = 400 N / 3 ≈ 133,3 N. Ingat usaha W = w × h tetap 600 J!',
      explanation:
        'KM = s / h = 4,5 / 1,5 = 3. Gaya dorong Fk = 400 / 3 = 133,3 N. Pesawat sederhana memperkecil gaya, bukan mengurangi usaha (W = 600 J tetap).',
    },
  ],
  badges: [
    { id: 0, name: 'Mekanik Terdaftar', desc: 'Melengkapi identitas diri di Bengkel Sains SMPN 10 Jember.' },
    { id: 1, name: 'Pengamat Jitu', desc: 'Merumuskan masalah dan dugaan awal fenomena usaha-energi.' },
    { id: 2, name: 'Pembelajar Tangguh', desc: 'Menuntaskan materi interaktif, menjodohkan, dan mini-kuis.' },
    { id: 3, name: 'Peneliti Lab Maya', desc: 'Merekam minimal 3 Data Simulasi dan mengidentifikasi variabel.' },
    { id: 4, name: 'Analis Data Sains', desc: 'Mengolah grafik perubahan energi dan menafsirkan polanya.' },
    { id: 5, name: 'Perancang Rekayasa', desc: 'Merancang sistem pesawat sederhana hemat gaya (KM >= 3).' },
    { id: 6, name: 'Penyimpul Cerdas', desc: 'Menyimpulkan hasil penyelidikan dan refleksi belajar.' },
    { id: 7, name: 'Master Mekanika', desc: 'Menyelesaikan evaluasi akhir materi Usaha, Energi & Pesawat Sederhana.' },
  ],
  sumberRujukan: [
    'Buku Siswa & Buku Guru Ilmu Pengetahuan Alam SMP/MTs Kelas VIII Kurikulum Merdeka, Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi Republik Indonesia.',
    'Hukum Kekekalan Energi Mekanik dan Teorema Usaha-Energi dalam mekanika klasik (tanpa gaya non-konservatif).',
    'Direktorat Jenderal Energi Baru, Terbarukan, dan Konservasi Energi (EBTKE), Kementerian ESDM RI (konsep umum energi surya, mikrohidro, dan biomassa).',
  ],
};
