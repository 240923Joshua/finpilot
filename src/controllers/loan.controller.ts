import { Router, Request, Response, NextFunction } from 'express';
import { LoanService } from '../services/loan.service';
import { LoanStatus, UserRole } from '../types/enums';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

// Submit loan application
router.post('/loans/apply', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, requestedAmount, tenureMonths } = req.body;
    if (!userId || !requestedAmount || !tenureMonths) {
      return res.status(400).json({ error: 'userId, requestedAmount, and tenureMonths are required' });
    }
    const app = await LoanService.applyForLoan({ userId, requestedAmount: Number(requestedAmount), tenureMonths: Number(tenureMonths) });
    res.status(201).json(app);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Officer Queue Fetch (Restricted to OFFICER and ADMIN roles via RBAC)
router.get('/officer/loans', authenticateToken, requireRole([UserRole.OFFICER, UserRole.ADMIN]), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const queue = await LoanService.getOfficerQueue();
    res.status(200).json(queue);
  } catch (error) {
    next(error);
  }
});

// Officer Action Override (Approve / Reject / Disburse) - Restricted to OFFICER & ADMIN
router.patch('/officer/loans/:id', authenticateToken, requireRole([UserRole.OFFICER, UserRole.ADMIN]), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status, remarks, approvedAmount } = req.body;
    if (!status || !Object.values(LoanStatus).includes(status)) {
      return res.status(400).json({ error: 'Valid status is required' });
    }
    const updated = await LoanService.updateApplicationStatus(id, status as LoanStatus, remarks || '', approvedAmount ? Number(approvedAmount) : undefined);
    res.status(200).json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Public/Direct Queue Endpoint for Frontend UI Dashboard
router.get('/loans/queue', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const queue = await LoanService.getOfficerQueue();
    res.status(200).json(queue);
  } catch (error) {
    next(error);
  }
});

// Direct Action Override (Approve / Reject / Disburse)
router.patch('/loans/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status, remarks, approvedAmount } = req.body;
    if (!status || !Object.values(LoanStatus).includes(status)) {
      return res.status(400).json({ error: 'Valid status is required' });
    }
    const updated = await LoanService.updateApplicationStatus(id, status as LoanStatus, remarks || 'Officer manual decision', approvedAmount ? Number(approvedAmount) : undefined);
    res.status(200).json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
