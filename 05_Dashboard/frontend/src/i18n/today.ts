import { defineText } from ".";

export const heroText = defineText(
  {
    noPlan: "No forecast for this region and date yet.",
    weekendTitle: "Weekend",
    weekendBody: "No PE today. The temperature chart is still below if you want a look.",
    peakCaption: "peak WBGT in school hours",
    safeAllDay: "Outdoors is safe",
    indoorOnly: "PE sessions",
    safeUntil: "Outdoors safe until",
    indoor: "Indoors",
    noMargin: "Without margin",
    noMarginTip: "The big number above already includes the 1.05 °C safety margin. This is the peak before the margin.",
    redHours: "Red hours",
    redHoursTip: "School hours with WBGT of 30.6 °C or higher (Red or Black). Avoid hard outdoor exercise in these hours.",
    none: "None",
    actual: "Actual",
    actualTip: "The WBGT peak that actually happened that day (estimated from ERA5). Archive mode only.",
    issued: "Issued",
    issuedTip: "When this forecast was made.",
  },
  {
    noPlan: "Belum ada prakiraan untuk wilayah dan tanggal ini.",
    weekendTitle: "Libur akhir pekan",
    weekendBody: "Tidak ada jadwal PJOK hari ini. Grafik suhunya tetap ada di bawah kalau ingin melihat.",
    peakCaption: "puncak WBGT jam sekolah",
    safeAllDay: "Lapangan aman",
    indoorOnly: "Sesi PJOK",
    safeUntil: "Lapangan aman sampai",
    indoor: "Indoor",
    noMargin: "Tanpa margin",
    noMarginTip: "Angka besar di atas sudah ditambah margin aman 1,05 °C. Ini puncaknya sebelum margin.",
    redHours: "Jam merah",
    redHoursTip: "Jam pelajaran dengan WBGT 30,6 °C ke atas (Merah atau Hitam). Hindari olahraga berat di luar pada jam ini.",
    none: "Tidak ada",
    actual: "Kenyataannya",
    actualTip: "Puncak WBGT yang benar-benar terjadi hari itu (estimasi dari ERA5). Hanya ada di mode arsip.",
    issued: "Terbit",
    issuedTip: "Waktu prakiraan ini dibuat.",
  },
);

export const hourStripText = defineText(
  {
    title: "Hour by hour",
    note: "07:00 to 15:00, colored by the forecast with the safety margin.",
    tip: "Green: exercise as usual. Yellow: add water breaks. Red: lower the intensity or move the hour. Black: move indoors.",
    noData: "no data",
  },
  {
    title: "Jam per jam",
    note: "07:00 sampai 15:00, warna mengikuti prakiraan dengan margin aman.",
    tip: "Hijau: olahraga biasa. Kuning: tambah jeda minum. Merah: kurangi intensitas atau geser jam. Hitam: pindah ke dalam ruangan.",
    noData: "tanpa data",
  },
);
