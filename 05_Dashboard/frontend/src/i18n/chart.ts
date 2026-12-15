import { defineText } from ".";

export const chartText = defineText(
  {
    emptyTitle: "WBGT curve",
    empty: "No hourly data for this selection yet.",
    title: "WBGT curve through the day",
    note: "The red line drives the decision.",
    noteObserved: "The red line drives the decision. The gray line is what actually happened.",
    tip: "Background bands mark the category limits: 27.8 / 30.6 / 33.4 °C.",
    safety: "Forecast + margin",
    balanced: "Forecast",
    observed: "Actual",
  },
  {
    emptyTitle: "Kurva WBGT",
    empty: "Data per jam belum ada untuk pilihan ini.",
    title: "Kurva WBGT sepanjang hari",
    note: "Garis merah dipakai untuk keputusan.",
    noteObserved: "Garis merah dipakai untuk keputusan. Garis abu-abu adalah yang benar-benar terjadi.",
    tip: "Pita latar menunjukkan batas kategori: 27,8 / 30,6 / 33,4 °C.",
    safety: "Prakiraan + margin",
    balanced: "Prakiraan",
    observed: "Kenyataan",
  },
);
