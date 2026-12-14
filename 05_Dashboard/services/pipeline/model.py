import numpy as np
import torch
from torch import nn

HORIZON = 24
DROPOUT = 0.1


class ChebConvDense(nn.Module):
    # Dense equivalent of pyg ChebConv(K=2): checkpoint layout is lins.0/lins.1 weights + conv-level bias.
    def __init__(self, in_channels, out_channels):
        super().__init__()
        self.lins = nn.ModuleList([
            nn.Linear(in_channels, out_channels, bias=False),
            nn.Linear(in_channels, out_channels, bias=False),
        ])
        self.bias = nn.Parameter(torch.zeros(out_channels))

    @staticmethod
    def fused(convs, x, lx):
        weight0 = torch.cat([conv.lins[0].weight for conv in convs], dim=0)
        weight1 = torch.cat([conv.lins[1].weight for conv in convs], dim=0)
        bias = torch.cat([conv.bias for conv in convs if conv.bias is not None])

        return nn.functional.linear(x, weight0, bias if len(bias) else None) + nn.functional.linear(lx, weight1)


class DenseGConvGRU(nn.Module):
    def __init__(self, in_channels, out_channels):
        super().__init__()
        self.conv_x_z = ChebConvDense(in_channels, out_channels)
        self.conv_x_r = ChebConvDense(in_channels, out_channels)
        self.conv_x_h = ChebConvDense(in_channels, out_channels)
        self.conv_h_z = ChebConvDense(out_channels, out_channels)
        self.conv_h_r = ChebConvDense(out_channels, out_channels)
        self.conv_h_h = ChebConvDense(out_channels, out_channels)
        self.out_channels = out_channels

    def project_x(self, x, laplacian):
        lx = torch.matmul(laplacian, x)
        return ChebConvDense.fused((self.conv_x_z, self.conv_x_r, self.conv_x_h), x, lx).chunk(3, dim=-1)

    def step(self, hidden, precomputed, laplacian):
        x_z, x_r, x_h = precomputed
        lh = torch.matmul(laplacian, hidden)
        h_z, h_r = ChebConvDense.fused((self.conv_h_z, self.conv_h_r), hidden, lh).chunk(2, dim=-1)

        update = torch.sigmoid(x_z + h_z)
        reset = torch.sigmoid(x_r + h_r)
        candidate_hidden = hidden * reset
        h_h = ChebConvDense.fused((self.conv_h_h,), candidate_hidden, torch.matmul(laplacian, candidate_hidden))
        candidate = torch.tanh(x_h + h_h)

        return update * hidden + (1 - update) * candidate


class STGNN(nn.Module):
    # Architecture copied from modeling notebook cell 14 (dense kernel), no pyg dependency.
    def __init__(self, graph, layers=2, hidden=64):
        super().__init__()
        self.encoder = nn.Sequential(nn.Linear(13, 32), nn.ReLU())
        self.cells = nn.ModuleList(
            DenseGConvGRU(32 if i == 0 else hidden, hidden) for i in range(layers)
        )
        self.dropout = nn.Dropout(DROPOUT)
        self.norm = nn.LayerNorm(hidden)
        self.head = nn.Sequential(nn.Linear(hidden, 32), nn.ReLU(), nn.Linear(32, HORIZON))

        self.register_buffer("edge_index", torch.as_tensor(graph["edge_index"]))
        self.register_buffer("edge_weight", torch.as_tensor(graph["edge_weight"]))
        self.register_buffer("L_scaled", torch.as_tensor(graph["L_scaled"]))
        self.lambda_max = graph["lambda_max"]

    def forward(self, x):
        encoded = self.encoder(x)
        states = [None] * len(self.cells)

        precomputed = self.cells[0].project_x(encoded, self.L_scaled)
        for step in range(encoded.shape[1]):
            step_pre = tuple(part[:, step] for part in precomputed)
            states[0] = self._step_layer(0, states, step_pre)
            current = states[0]

            for layer in range(1, len(self.cells)):
                current_input = self.dropout(current)
                projected = self.cells[layer].project_x(current_input.unsqueeze(1), self.L_scaled)
                states[layer] = self._step_layer(layer, states, tuple(part[:, 0] for part in projected))
                current = states[layer]

        return self.head(self.norm(sum(states)))

    def _step_layer(self, layer, states, precomputed):
        hidden = states[layer]
        if hidden is None:
            shape = precomputed[0].shape[:-1] + (self.cells[layer].out_channels,)
            hidden = precomputed[0].new_zeros(shape)

        return self.cells[layer].step(hidden, precomputed, self.L_scaled)


def load_selected(checkpoint_path, graph, target_mean, target_std):
    model = STGNN(graph)
    state = torch.load(checkpoint_path, map_location="cpu", weights_only=False)
    model.load_state_dict(state["best_model"], strict=True)
    model.eval()
    return model, float(target_mean), float(target_std)


@torch.no_grad()
def predict_window(model, window_72x38x13, target_mean, target_std):
    x = torch.as_tensor(np.asarray(window_72x38x13, dtype=np.float32)).unsqueeze(0)
    raw_z = model(x)[0].cpu().numpy()
    return (raw_z * target_std + target_mean).astype(np.float32)
