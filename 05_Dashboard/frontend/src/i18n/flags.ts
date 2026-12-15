import { defineText } from ".";

interface FlagText {
  name: string;
  range: string;
  guideline: string;
  short: string;
}

export const flagText = defineText(
  {
    flags: {
      Green: { name: "Green", range: "< 27.8 °C", guideline: "Exercise as usual", short: "Normal" },
      Yellow: { name: "Yellow", range: "27.8 – 30.6 °C", guideline: "Add water breaks and shade", short: "Water breaks" },
      Red: { name: "Red", range: "30.6 – 33.4 °C", guideline: "Shorter, lighter sessions, or move to another hour", short: "Lower intensity" },
      Black: { name: "Black", range: "≥ 33.4 °C", guideline: "Move indoors or reschedule", short: "Move indoors" },
    } as Record<string, FlagText>,
    plans: {
      "Full day outdoors": "Outdoors all day",
      "Outdoors until noon or later": "Outdoors until noon",
      "Outdoors until late morning": "Outdoors until about 10:00",
      "Early morning only": "Early morning only",
      "Indoors or light all day": "Indoors or light activity all day",
    } as Record<string, string>,
    moods: { neutral: "", Green: "Safe", Yellow: "Warm", Red: "Hot", Black: "Extreme heat" },
    allDay: "All day",
    safeAllDay: "Outdoor PE is safe for the whole school day.",
    tooHot: "Too hot for outdoor PE. Move every PE session indoors.",
    safeUntil: (time: string) => `Outdoor PE only until ${time}. After that, move indoors or switch to light activity.`,
  },
  {
    flags: {
      Green: { name: "Hijau", range: "< 27,8 °C", guideline: "Olahraga seperti biasa", short: "Normal" },
      Yellow: { name: "Kuning", range: "27,8 – 30,6 °C", guideline: "Tambah jeda minum dan berteduh", short: "Jeda minum" },
      Red: { name: "Merah", range: "30,6 – 33,4 °C", guideline: "Sesi lebih pendek dan ringan, atau geser jamnya", short: "Kurangi intensitas" },
      Black: { name: "Hitam", range: "≥ 33,4 °C", guideline: "Pindah ke dalam ruangan atau jadwal ulang", short: "Pindah indoor" },
    },
    plans: {
      "Full day outdoors": "Bisa di luar seharian",
      "Outdoors until noon or later": "Di luar sampai siang",
      "Outdoors until late morning": "Di luar sampai jam 10-an",
      "Early morning only": "Pagi saja",
      "Indoors or light all day": "Indoor atau ringan seharian",
    },
    moods: { neutral: "", Green: "Aman", Yellow: "Hangat", Red: "Panas", Black: "Panas ekstrem" },
    allDay: "Seharian",
    safeAllDay: "Aman olahraga di lapangan sepanjang jam sekolah.",
    tooHot: "Terlalu panas untuk olahraga di luar. Pindahkan semua sesi PJOK ke dalam ruangan.",
    safeUntil: (time: string) => `Olahraga di lapangan hanya sampai ${time}. Lewat dari itu, pindah ke dalam atau pilih aktivitas ringan.`,
  },
);
