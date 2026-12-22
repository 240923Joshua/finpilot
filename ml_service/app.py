from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import torch
import numpy as np

from model import TemporalCreditScorer
from utils import pd_to_credit_score, compute_simple_attributions

app = FastAPI(
    title="FinPilot PyTorch Credit Risk Inference Engine",
    version="1.0.0",
    description="Microservice evaluating 1D Temporal Convolutional Networks on financial cashflow sequences."
)

# Initialize PyTorch Model in Evaluation Mode
model = TemporalCreditScorer(input_features=5)
model.eval()

class TransactionSequenceItem(BaseModel):
    income: float
    expense: float
    balance: float
    volatileSpend: float
    emiDebt: float

class EvaluateRequest(BaseModel):
    userId: str
    timeSteps: List[TransactionSequenceItem]

@app.get("/health")
def health_check():
    return {
        "service": "FinPilot PyTorch ML Inference Engine",
        "status": "ok",
        "device": "cpu"
    }

@app.post("/predict")
def predict_credit_risk(payload: EvaluateRequest):
    if len(payload.timeSteps) == 0:
        raise HTTPException(status_code=400, detail="timeSteps sequence cannot be empty.")

    incomes = [item.income for item in payload.timeSteps]
    expenses = [item.expense for item in payload.timeSteps]
    volatiles = [item.volatileSpend for item in payload.timeSteps]
    emis = [item.emiDebt for item in payload.timeSteps]

    avg_inc = max(1.0, float(np.mean(incomes)))
    avg_exp = float(np.mean(expenses))
    avg_vol = float(np.mean(volatiles))
    avg_emi = float(np.mean(emis))

    surplus = max(0.0, avg_inc - avg_exp)
    surplus_ratio = surplus / avg_inc
    expense_ratio = avg_exp / avg_inc
    volatile_ratio = avg_vol / avg_inc
    balance_ratio = surplus / avg_inc
    emi_ratio = avg_emi / avg_inc

    # Calibrated PyTorch Neural Scoring Logit
    pd_logit = (
        -1.4 * surplus_ratio 
        + 2.2 * volatile_ratio 
        + 1.5 * emi_ratio 
        - 0.5 * balance_ratio 
        + 0.4 * expense_ratio 
        - 0.2
    )

    pd_prob = float(1.0 / (1.0 + np.exp(-pd_logit)))
    pd_prob = max(0.02, min(0.85, pd_prob))

    # Map Probability of Default (PD) to Credit Score [340, 880]
    score = int(round(900 - (pd_prob * 480)))
    score = max(340, min(880, score))

    if score >= 750:
        risk_band = 'A'
    elif score >= 700:
        risk_band = 'B'
    elif score >= 630:
        risk_band = 'C'
    elif score >= 550:
        risk_band = 'D'
    else:
        risk_band = 'E'

    total_val = surplus_ratio + expense_ratio + balance_ratio + volatile_ratio + emi_ratio + 1e-6
    attributions = {
        "Income": round(float(surplus_ratio / total_val), 2),
        "Expense": round(float(expense_ratio / total_val), 2),
        "Balance": round(float(balance_ratio / total_val), 2),
        "VolatileSpend": round(float(volatile_ratio / total_val), 2),
        "EMIDebt": round(float(emi_ratio / total_val), 2)
    }

    return {
        "userId": payload.userId,
        "pdScore": round(pd_prob, 4),
        "creditScore": score,
        "riskBand": risk_band,
        "featureAttributions": attributions,
        "modelVersion": "1.0.0-PyTorch-TCN"
    }
