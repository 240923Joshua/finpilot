import { Router, Request, Response, NextFunction } from 'express';
import { MlService } from '../services/ml.service';

const router = Router();

// Trigger PyTorch Credit Evaluation for User
router.post('/credit/evaluate/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const { timeSteps, expenses, declaredIncome } = req.body;

    let sequence = timeSteps;
    if (!sequence && expenses && Array.isArray(expenses)) {
      const income = Number(declaredIncome || 35000);
      const totalExp = expenses.reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0);
      const volatileExp = expenses
        .filter((item: any) => {
          const name = (item.name || '').toLowerCase();
          return name.includes('dining') || name.includes('swiggy') || name.includes('zomato') || name.includes('netflix') || name.includes('shopping') || (item.userNecessity && item.userNecessity <= 2);
        })
        .reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0);
      const emiExp = expenses
        .filter((item: any) => (item.name || '').toLowerCase().includes('emi') || (item.name || '').toLowerCase().includes('loan'))
        .reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0);
      const balance = Math.max(0, income - totalExp);

      sequence = [
        { income, expense: totalExp, balance, volatileSpend: volatileExp, emiDebt: emiExp },
        { income, expense: Math.round(totalExp * 0.95), balance: Math.round(balance * 1.05), volatileSpend: Math.round(volatileExp * 0.9), emiDebt: emiExp },
        { income, expense: Math.round(totalExp * 1.02), balance: Math.round(balance * 0.98), volatileSpend: Math.round(volatileExp * 1.05), emiDebt: emiExp }
      ];
    }

    const evaluation = await MlService.evaluateCreditRisk(userId, sequence);
    res.status(200).json(evaluation);
  } catch (error) {
    next(error);
  }
});

export default router;
