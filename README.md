# UAS GSD Group 4: Heat Stress Forecasting for PJOK Scheduling in East Java

Spatio temporal GNN forecasting of hourly WBGT for 38 regencies and cities in East Java,
used to recommend safe physical education (PJOK) session times.

## Folder layout

| Folder | Contents |
|---|---|
| 01_Documents | Revised proposal (PDF and DOCX) and presentation script |
| 02_Notebooks | `UASGSD_2026.ipynb` (data understanding, original), `UASGSD_2026_split_windows.ipynb` (full pipeline up to sliding windows), `knowledge_graph_construction.ipynb` |
| 03_Data/raw | Integrated dataset (parquet), data dictionary, region list, elevation, geoBoundaries ADM2 polygons |
| 03_Data/processed/sliding_windows | `region_graph.npz` and `preprocessing_config.json`. `model_windows.npz` (about 210 MB) is not stored here because it exceeds the GitHub file limit; running the notebook recreates it |
| 03_Data/processed/knowledge_graph | Edge lists, adjacency matrix and region table from the knowledge graph notebook |
| 04_Outputs | Tables and figures produced by the notebooks |

## Running the main notebook

1. Open `02_Notebooks/UASGSD_2026_split_windows.ipynb` in Colab or Jupyter.
2. Run all cells. The datasets download automatically into a `data/` folder next to the notebook,
   so the files in `03_Data/raw` are a backup copy.
3. Outputs are written to `outputs/` and `data/processed/`.

## Key settings

* Split: train 2015 to 2022, validation 2023, test 2024 to 2025
* Standardization uses training statistics only
* Window: 72 input hours, 24 forecast hours (input 72 x 38 x 13, target 38 x 24)
* WBGT: Liljegren method via thermofeel
* Graph: ADJACENT_TO and SIMILAR_ELEVATION_TO edges, combined with alpha = 0.5
