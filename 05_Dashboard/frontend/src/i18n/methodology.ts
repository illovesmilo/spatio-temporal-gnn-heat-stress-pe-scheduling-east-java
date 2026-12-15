import { defineText } from ".";
import type { AnyRecord } from "../types";

interface SectionText {
  nav: string;
  title: string;
  takeaway: string;
}

type SectionId = "data" | "graf" | "fitur" | "model" | "multiseed" | "keputusan" | "batas";

// Table rows use their keys as column headers, so each language has its own keys.
interface Tables {
  sources: AnyRecord[];
  features: AnyRecord[];
  splits: AnyRecord[];
  decisions: AnyRecord[];
  limits: AnyRecord[];
}

export const methodologyText = defineText(
  {
    navLabel: "Methodology sections",
    sections: {
      data: {
        nav: "Data sources",
        title: "1. Data sources",
        takeaway: "Hourly weather from ERA5 reanalysis for 38 regencies and cities. WBGT is computed with the Liljegren formula, not measured in the field.",
      },
      graf: {
        nav: "Graph",
        title: "2. Knowledge graph",
        takeaway:
          "Every region is connected, none is isolated. The HAS_RISK_LEVEL edges (3.66 million) are labels only and never enter the model, so no labels leak.",
      },
      fitur: {
        nav: "Features",
        title: "3. Features and data splits",
        takeaway: "Mean and std come from training data only, so the model never peeks at future data.",
      },
      model: {
        nav: "Model",
        title: "4. Selected model and A-F ablation",
        takeaway:
          "Across 3 seeds, the elevation graph (C: 0.6189 ± 0.0009 °C) ties with the graph-free GRU (A) and the edgeless model (E). The difference is that C is the most stable across seeds and always beats the random graph (F).",
      },
      multiseed: {
        nav: "3 seeds",
        title: "5. 3-seed test and oversmoothing",
        takeaway:
          "The elevation graph is the most stable (std 0.0009 °C) and always beats the random graph (by 0.0130 °C). Suspected oversmoothing on the adjacency graph (B1/B2/B3) did not show up. One caveat: graph models train about 10x slower (36 vs. 3.5 seconds per epoch).",
      },
      keputusan: {
        nav: "Decisions",
        title: "6. From numbers to decisions",
        takeaway:
          "The raw model underestimates the hottest hours. Quantile mapping fixes the bias, then the +1.05 °C margin adds false alarms on purpose so far fewer red hours slip through.",
      },
      batas: {
        nav: "Limitations",
        title: "7. Limitations",
        takeaway: "Read the numbers in the Test results tab with these caveats in mind, especially that WBGT is computed (not measured) and holidays were not removed.",
      },
    } as Record<SectionId, SectionText>,

    graphItem: "Item",
    graphValue: "Value",
    graphSummary: "Graph summary (graph_summary.json)",
    graphAlpha: "Characteristics per alpha (the selected model uses alpha=0)",
    graphNodes: "Nodes",
    graphEdges: "Edges",
    graphAdjacent: "72 (including 2 across the Madura Strait),",
    graphSimilar: "70, and 129 in the weighted union. Alpha was tuned on validation, and alpha=0 (elevation only) won.",

    featuresCaption: "13 model features",
    splitsCaption: "Chronological splits & windows",

    modelConfig: (layers: string, hidden: string, lr: string, seed: string) =>
      `${layers} GConvGRU layers (Chebyshev K=2), hidden ${hidden}, lr ${lr}, seed ${seed}`,
    modelFallback: "2 GConvGRU layers, hidden 64",
    modelBody:
      "Encoder 13->32 ReLU shared across region-hours; residual between layers + LayerNorm; MLP head 64->32->24; MSE loss; dropout 0.1. Selected validation MAE 0.586 °C.",
    ablationMain: "Main ablation A-F",
    ablationSecondary: "Secondary variants (LSTM, naive, H32, lr, L loss)",

    multiseedSummary: "Multiseed summary A/C/E/F",
    pairedBootstrap: "Paired bootstrap (follow-up)",
    oversmoothing: "Oversmoothing B1/B2/B3",
    allRuns: "All 24 runs (follow-up)",

    decisionsCaption: "Steps from forecast to timetable",

    tables: {
      sources: [
        { Source: "Open-Meteo Historical Archive (ERA5 seamless)", Content: "temperature_2m, relative_humidity_2m, wind_speed_10m (m/s), shortwave_radiation; hourly, Asia/Jakarta" },
        { Source: "Open-Meteo Elevation API + elevasi_jawa_timur.csv", Content: "Elevation of 38 regencies and cities; original fetch coordinates" },
        { Source: "geoBoundaries ADM2 (BIG/BPS)", Content: "Administrative polygons for the adjacency graph & map" },
        { Source: "thermofeel Liljegren", Content: "WBGT = 0.7*Tnw + 0.2*Tg + 0.1*Ta from 4 weather variables + solar geometry" },
        { Source: "Coverage", Content: "38 regions x 96,432 hours (2015-2025) = 3,664,416 region-hours" },
      ],
      features: [
        { Group: "Static (4)", Features: "latitude, longitude, elevation, is_city", Scaling: "lat/lon/elev: KG rescaled (cell-6); is_city: not scaled" },
        {
          Group: "Weather (5)",
          Features: "temperature_2m, relative_humidity_2m, wind_speed_10m, shortwave_radiation, wbgt_estimation_c",
          Scaling: "Mean/std from train 2015-2022 only",
        },
        { Group: "Time (4)", Features: "hour_sin, hour_cos, day_sin, day_cos (leap-aware)", Scaling: "Not scaled" },
      ],
      splits: [
        { Split: "Train 2015-2022", Windows: 70033, Notes: "Stride 13; early stopping on validation" },
        { Split: "Validation 2023", Windows: 8737, Notes: "Model selection, fitting quantile mapping + margin" },
        { Split: "Test 2024-2025", Windows: 17521, Notes: "Final evaluation only; 72-hour lookback, 24-hour horizon" },
      ],
      decisions: [
        { Step: "Balanced", Rule: "Quantile mapping per region x hour, fit on 2023, frozen for test" },
        { Step: "Safety-first", Rule: "Balanced + 1.05 °C (margin picked by best F2 on 2023 validation)" },
        { Step: "Cut-off", Rule: "First Red/Black school slot (Safety-first); 15 = none all day" },
        { Step: "Plan class", Rule: ">=15 all day, 12-14 until noon+, 10-11 until late morning, 8-9 morning only, <8 indoor/light" },
        { Step: "Publishing", Rule: "23:00 WIB the night before; school hours 07:00-14:00 (hourly slots), 2-hour PE sessions for the P4 evaluation" },
      ],
      limits: [
        { Limitation: "Transductive", Detail: "Same 38 regions in train & test; results don't apply to regions outside East Java" },
        { Limitation: "Estimated WBGT", Detail: "Liljegren model on reanalysis data, not field measurements" },
        { Limitation: "Seed", Detail: "Most models use 1 seed (42); multiseed 42/123/2024 covers A/C/E/F (Dimas)" },
        { Limitation: "Calendar", Detail: "Holidays not removed; timetable evaluated Monday-Friday only" },
        { Limitation: "Live", Detail: "ERA5 can lag a few days; live mode stitches archive->forecast and labels the source" },
        { Limitation: "Results as-is", Detail: "Adjacency-only (B) does worse; C (elevation) ties with GRU on test, but was picked on validation" },
      ],
    } as Tables,
  },
  {
    navLabel: "Sub-bagian metodologi",
    sections: {
      data: {
        nav: "Sumber data",
        title: "1. Sumber data",
        takeaway: "Cuaca per jam dari reanalysis ERA5 untuk 38 kab/kota. WBGT-nya dihitung dengan rumus Liljegren, tidak diukur langsung di lapangan.",
      },
      graf: {
        nav: "Graf",
        title: "2. Knowledge graph",
        takeaway:
          "Semua wilayah terhubung, tidak ada yang terisolasi. Edge HAS_RISK_LEVEL (3,66 juta) cuma label dan tidak pernah masuk ke model, jadi tidak ada kebocoran label.",
      },
      fitur: {
        nav: "Fitur",
        title: "3. Fitur dan pembagian data",
        takeaway: "Mean dan std dihitung dari data train saja, jadi model tidak pernah mengintip data masa depan.",
      },
      model: {
        nav: "Model",
        title: "4. Model terpilih dan ablasi A-F",
        takeaway:
          "Dengan 3 seed, graf elevasi (C: 0,6189 ± 0,0009 °C) seri dengan GRU tanpa graf (A) dan tanpa edge (E). Bedanya, C paling stabil antar-seed dan selalu mengalahkan graf acak (F).",
      },
      multiseed: {
        nav: "3 seed",
        title: "5. Uji 3 seed dan oversmoothing",
        takeaway:
          "Graf elevasi paling stabil (std 0,0009 °C) dan selalu lebih baik dari graf acak (selisih 0,0130 °C). Dugaan oversmoothing di graf adjacency (B1/B2/B3) tidak terbukti. Satu catatan: model graf sekitar 10x lebih lambat dilatih (36 vs 3,5 detik per epoch).",
      },
      keputusan: {
        nav: "Keputusan",
        title: "6. Dari angka ke keputusan",
        takeaway:
          "Model mentah meremehkan jam terpanas. Quantile mapping membetulkan biasnya, lalu margin +1,05 °C sengaja menambah alarm palsu supaya jauh lebih sedikit jam merah yang terlewat.",
      },
      batas: {
        nav: "Keterbatasan",
        title: "7. Keterbatasan",
        takeaway: "Baca angka di tab Hasil uji dengan catatan ini, terutama soal WBGT yang dihitung (bukan diukur) dan hari libur yang tidak dibuang.",
      },
    },

    graphItem: "Item",
    graphValue: "Nilai",
    graphSummary: "Ringkasan graf (graph_summary.json)",
    graphAlpha: "Karakteristik per alpha (alpha=0 dipakai model terpilih)",
    graphNodes: "Node",
    graphEdges: "Edge",
    graphAdjacent: "72 (termasuk 2 lintas Selat Madura),",
    graphSimilar: "70, gabungan berbobot 129. Alpha dituning di validasi; alpha=0 (hanya elevasi) yang terpilih.",

    featuresCaption: "13 fitur model",
    splitsCaption: "Split kronologis & window",

    modelConfig: (layers, hidden, lr, seed) => `${layers} layer GConvGRU (Chebyshev K=2), hidden ${hidden}, lr ${lr}, seed ${seed}`,
    modelFallback: "2 layer GConvGRU, hidden 64",
    modelBody:
      "Encoder 13->32 ReLU per wilayah-jam yang sama; residual antar-layer + LayerNorm; head MLP 64->32->24; loss MSE; dropout 0,1. Validasi MAE terpilih 0,586 °C.",
    ablationMain: "Ablasi utama A-F",
    ablationSecondary: "Varian sekunder (LSTM, naive, H32, lr, L loss)",

    multiseedSummary: "Ringkasan multiseed A/C/E/F",
    pairedBootstrap: "Paired bootstrap (follow-up)",
    oversmoothing: "Oversmoothing B1/B2/B3",
    allRuns: "Semua 24 run (follow-up)",

    decisionsCaption: "Langkah dari prakiraan ke jadwal",

    tables: {
      sources: [
        { Sumber: "Open-Meteo Historical Archive (ERA5 seamless)", Isi: "temperature_2m, relative_humidity_2m, wind_speed_10m (m/s), shortwave_radiation; per jam, Asia/Jakarta" },
        { Sumber: "Open-Meteo Elevation API + elevasi_jawa_timur.csv", Isi: "Elevasi 38 kab/kota; koordinat fetch asli" },
        { Sumber: "geoBoundaries ADM2 (BIG/BPS)", Isi: "Poligon administratif untuk graf adjacency & peta" },
        { Sumber: "thermofeel Liljegren", Isi: "WBGT = 0,7*Tnw + 0,2*Tg + 0,1*Ta dari 4 variabel cuaca + geometri matahari" },
        { Sumber: "Cakupan", Isi: "38 wilayah x 96.432 jam (2015-2025) = 3.664.416 region-hours" },
      ],
      features: [
        { Kelompok: "Statik (4)", Fitur: "latitude, longitude, elevation, is_city", Skala: "lat/lon/elev: KG rescaled (cell-6); is_city: tidak diskala" },
        {
          Kelompok: "Cuaca (5)",
          Fitur: "temperature_2m, relative_humidity_2m, wind_speed_10m, shortwave_radiation, wbgt_estimation_c",
          Skala: "Mean/std train 2015-2022 saja",
        },
        { Kelompok: "Waktu (4)", Fitur: "hour_sin, hour_cos, day_sin, day_cos (leap-aware)", Skala: "Tidak diskala" },
      ],
      splits: [
        { Split: "Train 2015-2022", Window: 70033, Catatan: "Stride 13; early stopping di validasi" },
        { Split: "Validation 2023", Window: 8737, Catatan: "Hull: seleksi model, fit quantile mapping + margin" },
        { Split: "Test 2024-2025", Window: 17521, Catatan: "Evaluasi akhir saja; lookback 72 jam, horizon 24 jam" },
      ],
      decisions: [
        { Langkah: "Balanced", Aturan: "Quantile mapping per wilayah x jam, difit di 2023, dibekukan untuk test" },
        { Langkah: "Safety-first", Aturan: "Balanced + 1,05 °C (margin dipilih F2 terbaik di validasi 2023)" },
        { Langkah: "Cut-off", Aturan: "Slot sekolah Merah/Hitam pertama (Safety-first); 15 = tidak ada sepanjang hari" },
        { Langkah: "Kelas plan", Aturan: ">=15 sepanjang hari, 12-14 sampai siang+, 10-11 menjelang siang, 8-9 pagi saja, <8 indoor/ringan" },
        { Langkah: "Penerbitan", Aturan: "23:00 WIB malam sebelumnya; jam sekolah 07:00-14:00 (slot per jam), sesi PJOK 2 jam untuk evaluasi P4" },
      ],
      limits: [
        { Batasan: "Transductive", Detail: "38 wilayah yang sama di train & test; hasil tidak berlaku untuk wilayah di luar Jawa Timur" },
        { Batasan: "WBGT estimasi", Detail: "Model Liljegren dari data reanalysis, bukan pengukuran lapangan" },
        { Batasan: "Seed", Detail: "Sebagian besar model 1 seed (42); multiseed 42/123/2024 mencakup A/C/E/F (Dimas)" },
        { Batasan: "Kalender", Detail: "Hari libur tidak dihapus; evaluasi jadwal Senin-Jumat saja" },
        { Batasan: "Live", Detail: "ERA5 bisa lag beberapa hari; mode live memakai stitching archive->forecast dan dilabeli sumbernya" },
        { Batasan: "Hasil uji apa adanya", Detail: "Adjacency-only (B) lebih buruk; C (elevation) seri dengan GRU di test, tapi terpilih dari validasi" },
      ],
    },
  },
);
