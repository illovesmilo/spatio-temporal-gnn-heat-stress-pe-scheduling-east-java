import { defineText } from ".";

export const appText = defineText(
  {
    subtitle: "When outdoor PE is still safe, hour by hour, for 38 regencies and cities in East Java.",
    loading: "Loading",
    archiveStatus: "2024-2025 test archive. Each forecast was made at 23:00 the night before, then compared with what actually happened.",
    liveMissing: "The latest forecast isn't out yet. The nightly pipeline hasn't run, so use archive mode for now.",
    liveIssued: (issued: string, source: string) => `Forecast issued ${issued} from ${source}.`,
    stale: " Over 36 hours old, so the nightly pipeline may have failed.",
    archiveErrorBefore: "Couldn't load the archive data. Run ",
    archiveErrorAfter: " and reload the page.",
    footerModel: "ST-GNN model, trained on ERA5 weather data from 2015-2022.",
    footerWbgt: "WBGT here is computed (Liljegren), not measured with a field instrument.",
  },
  {
    subtitle: "Jam berapa olahraga di lapangan masih aman, untuk 38 kab/kota di Jawa Timur.",
    loading: "Memuat",
    archiveStatus: "Arsip uji 2024-2025. Prakiraan dibuat pukul 23:00 malam sebelumnya, lalu dibandingkan dengan suhu yang benar-benar terjadi.",
    liveMissing: "Prakiraan terbaru belum terbit. Pipeline malam belum jalan, sementara pakai mode arsip dulu.",
    liveIssued: (issued: string, source: string) => `Prakiraan terbit ${issued} dari ${source}.`,
    stale: " Sudah lebih dari 36 jam, mungkin pipeline malam gagal.",
    archiveErrorBefore: "Data arsip gagal dimuat. Jalankan ",
    archiveErrorAfter: " lalu muat ulang halaman.",
    footerModel: "Model ST-GNN, dilatih dengan data cuaca ERA5 2015-2022.",
    footerWbgt: "WBGT di sini hasil hitungan (Liljegren), bukan alat ukur di lapangan.",
  },
);

export const tabsText = defineText(
  {
    aria: "Dashboard sections",
    labels: { "hari-ini": "Today", peta: "Map", mingguan: "Weekly", hasil: "Test results", graf: "Graph", metodologi: "Methodology" },
  },
  {
    aria: "Bagian dashboard",
    labels: { "hari-ini": "Hari ini", peta: "Peta", mingguan: "Mingguan", hasil: "Hasil uji", graf: "Graf", metodologi: "Metodologi" },
  },
);

export const controlText = defineText(
  {
    data: "Data",
    sourceAria: "Data source",
    modes: { archive: "Archive 2024-25", live: "Latest" },
    date: "Date",
    prevDay: "Previous day",
    nextDay: "Next day",
    liveDateAria: "Latest date",
    latestOption: (date: string) => `${date} (latest)`,
    notIssued: "Not issued yet",
    region: "Regency/city",
  },
  {
    data: "Data",
    sourceAria: "Sumber data",
    modes: { archive: "Arsip 2024-25", live: "Terbaru" },
    date: "Tanggal",
    prevDay: "Hari sebelumnya",
    nextDay: "Hari berikutnya",
    liveDateAria: "Tanggal terbaru",
    latestOption: (date: string) => `${date} (Terbaru)`,
    notIssued: "Belum terbit",
    region: "Kab/Kota",
  },
);

export const themeText = defineText(
  {
    aria: "Theme",
    labels: { light: "Light mode", dark: "Dark mode", system: "Match system" },
  },
  {
    aria: "Tema tampilan",
    labels: { light: "Mode terang", dark: "Mode gelap", system: "Ikuti sistem" },
  },
);

export const splashText = defineText(
  {
    aria: "Loading Jam Merah PJOK",
    sub: "Reading the sky over 38 regencies and cities in East Java",
  },
  {
    aria: "Memuat Jam Merah PJOK",
    sub: "Membaca langit 38 kab/kota Jawa Timur",
  },
);
