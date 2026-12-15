import { defineText } from ".";

export const weekText = defineText(
  {
    title: (region: string) => `Monday to Friday, ${region}`,
    noteArchive: "Click a day to open its details.",
    noteLive: "Forecasts only go out one day ahead.",
    noSchool: "No school",
    notYet: "Not published yet",
    monthlyTitle: "Monthly pattern 2024-2025",
    monthlyNote: "Median first hour that turns Red or Black. 15 means safe until school ends.",
    monthlyTip: "The higher the number, the longer students can exercise outdoors. Useful for planning a semester.",
    regionCol: "Regency/city",
    safeUntil: "Safe until",
    axisNote: (from: string, to: string) => `Vertical axis: hour (${from} to ${to}).`,
  },
  {
    title: (region: string) => `Senin sampai Jumat, ${region}`,
    noteArchive: "Klik salah satu hari untuk membuka rinciannya.",
    noteLive: "Prakiraan hanya terbit untuk satu hari ke depan.",
    noSchool: "Libur",
    notYet: "Belum terbit",
    monthlyTitle: "Pola bulanan 2024-2025",
    monthlyNote: "Median jam pertama yang masuk Merah atau Hitam. Angka 15 berarti aman sampai pulang sekolah.",
    monthlyTip: "Makin besar angkanya, makin lama anak-anak bisa olahraga di lapangan. Berguna untuk menyusun jadwal satu semester.",
    regionCol: "Kab/Kota",
    safeUntil: "Aman sampai",
    axisNote: (from: string, to: string) => `Sumbu tegak: jam (${from} sampai ${to}).`,
  },
);
