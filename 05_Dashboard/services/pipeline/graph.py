import numpy as np
import pandas as pd

from .regions import KG, load_config


def build_alpha0_graph():
    # Modeling cell 8 with alpha=0.0: elevation graph only (70 undirected edges).
    # NOTE: region_graph.npz holds the alpha=0.5 combined graph — intentionally not loaded here.
    region_order = load_config()["region_order"]
    position = {region: i for i, region in enumerate(region_order)}

    edges = pd.read_csv(KG / "edges_similar_elevation_to.csv", dtype={"src": str, "dst": str})
    weight_column = "w_elev" if "w_elev" in edges.columns else "weight"

    matrix = np.zeros((38, 38), dtype=np.float32)
    for src, dst, weight in edges[["src", "dst", weight_column]].itertuples(index=False):
        matrix[position[src], position[dst]] = weight
        matrix[position[dst], position[src]] = weight

    edge_index = np.argwhere(matrix != 0).T.astype(np.int64)
    edge_weight = matrix[edge_index[0], edge_index[1]].astype(np.float32)

    degree = matrix.sum(axis=1)
    inv_sqrt = 1.0 / np.sqrt(np.maximum(degree, 1e-12))
    normalised = matrix * inv_sqrt[:, None] * inv_sqrt[None, :]
    laplacian = np.eye(38, dtype=np.float32) - normalised
    lambda_max = float(np.linalg.eigvalsh(laplacian).max())

    return {
        "edge_index": edge_index,
        "edge_weight": edge_weight,
        "L_scaled": (2.0 / lambda_max * laplacian - np.eye(38, dtype=np.float32)).astype(np.float32),
        "lambda_max": lambda_max,
        "undirected_edges": int(edge_index.shape[1] // 2),
    }
