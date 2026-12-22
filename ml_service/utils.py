import torch
import numpy as np

def pd_to_credit_score(pd_prob: float) -> tuple[int, str]:
    """
    Maps Probability of Default (PD) [0.0, 1.0] to FinPilot Credit Score [300, 900] & Risk Band
    """
    # Inverse scaling: Lower PD -> Higher Credit Score
    score = int(900 - (pd_prob * 600))
    score = max(300, min(900, score))

    if score >= 800:
        band = 'A'
    elif score >= 720:
        band = 'B'
    elif score >= 650:
        band = 'C'
    elif score >= 580:
        band = 'D'
    else:
        band = 'E'

    return score, band

def compute_simple_attributions(input_tensor: torch.Tensor) -> dict:
    """
    Computes feature attributions across sequence timesteps
    Features: [Income, Expense, Balance, VolatileSpend, EMIDebt]
    """
    features = ["Income", "Expense", "Balance", "VolatileSpend", "EMIDebt"]
    # Input tensor shape: (1, 5, 30) -> average across timesteps
    mean_vals = input_tensor.squeeze(0).mean(dim=1).detach().numpy()

    # Calculate heuristic feature weights for explainable UI cards
    total = np.sum(np.abs(mean_vals)) + 1e-6
    attributions = {}
    for idx, name in enumerate(features):
        weight = float(mean_vals[idx] / total)
        attributions[name] = round(weight, 4)

    return attributions
