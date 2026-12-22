import torch
import torch.nn as nn
import torch.nn.functional as F

class Chomp1d(nn.Module):
    """
    Chomps padding from the end of the sequence to ensure causality (no future leakage)
    """
    def __init__(self, chomp_size):
        super(Chomp1d, self).__init__()
        self.chomp_size = chomp_size

    def forward(self, x):
        return x[:, :, :-self.chomp_size].contiguous() if self.chomp_size > 0 else x

class TemporalBlock(nn.Module):
    """
    1D Dilated Causal Convolutional Block for Temporal Cashflow Sequences
    """
    def __init__(self, n_inputs, n_outputs, kernel_size, stride, dilation, padding, dropout=0.2):
        super(TemporalBlock, self).__init__()
        self.conv1 = nn.Conv1d(n_inputs, n_outputs, kernel_size,
                               stride=stride, padding=padding, dilation=dilation)
        self.chomp1 = Chomp1d(padding)
        self.relu1 = nn.ReLU()
        self.dropout1 = nn.Dropout(dropout)

        self.conv2 = nn.Conv1d(n_outputs, n_outputs, kernel_size,
                               stride=stride, padding=padding, dilation=dilation)
        self.chomp2 = Chomp1d(padding)
        self.relu2 = nn.ReLU()
        self.dropout2 = nn.Dropout(dropout)

        self.net = nn.Sequential(
            self.conv1, self.chomp1, self.relu1, self.dropout1,
            self.conv2, self.chomp2, self.relu2, self.dropout2
        )
        self.downsample = nn.Conv1d(n_inputs, n_outputs, 1) if n_inputs != n_outputs else None
        self.relu = nn.ReLU()

    def forward(self, x):
        out = self.net(x)
        res = x if self.downsample is None else self.downsample(x)
        return self.relu(out + res)

class TemporalCreditScorer(nn.Module):
    """
    PyTorch TCN Architecture for Credit Risk Probability of Default (PD) Prediction
    Input Shape: (Batch_Size, Num_Features, Sequence_Length)
    Output: Continuous Probability of Default [0.0, 1.0]
    """
    def __init__(self, input_features=5, num_channels=[16, 32, 64], kernel_size=3, dropout=0.2):
        super(TemporalCreditScorer, self).__init__()
        layers = []
        num_levels = len(num_channels)
        for i in range(num_levels):
            dilation_size = 2 ** i
            in_channels = input_features if i == 0 else num_channels[i-1]
            out_channels = num_channels[i]
            padding = (kernel_size - 1) * dilation_size
            layers.append(TemporalBlock(in_channels, out_channels, kernel_size, stride=1,
                                        dilation=dilation_size, padding=padding,
                                        dropout=dropout))

        self.tcn = nn.Sequential(*layers)
        self.global_pool = nn.AdaptiveAvgPool1d(1)
        self.fc1 = nn.Linear(num_channels[-1], 32)
        self.fc_out = nn.Linear(32, 1)

    def forward(self, x):
        # x shape: (B, C, L)
        y = self.tcn(x)
        y = self.global_pool(y).squeeze(-1) # (B, 64)
        h = F.relu(self.fc1(y))
        pd_logit = self.fc_out(h)
        pd_prob = torch.sigmoid(pd_logit) # Probability of Default [0, 1]
        return pd_prob
