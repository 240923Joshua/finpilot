import { Router, Request, Response, NextFunction } from 'express';
import { AaService } from '../services/aa.service';
import { ConsentStatus } from '../types/enums';
import crypto from 'crypto';

const router = Router();

// 1. Generate Bank OTP for Account Aggregator Mobile Verification
router.post('/aa/otp/generate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phoneNumber, bankName } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ error: 'phoneNumber is required' });
    }
    const referenceId = `AA-OTP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    res.status(200).json({
      message: `OTP sent successfully to ${phoneNumber} via ${bankName || 'State Bank of India'} AA Gateway`,
      referenceId,
      expiresIn: 300
    });
  } catch (error) {
    next(error);
  }
});

// 2. Verify Bank OTP & Activate AA Consent Handle
router.post('/aa/otp/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, referenceId, otp, bankName } = req.body;
    if (!userId || !otp) {
      return res.status(400).json({ error: 'userId and otp are required' });
    }

    if (otp !== '123456' && otp !== '999999' && otp.length !== 6) {
      return res.status(400).json({ error: 'Invalid OTP entered. Please use 123456 for demo.' });
    }

    // Initiate and immediately activate AA consent
    const consent = await AaService.initiateConsent({
      userId,
      fipId: bankName ? `FIP-${bankName.toUpperCase().replace(/\s+/g, '-')}` : 'FIP-SBI-001'
    });
    await AaService.updateConsentStatus(consent.consentHandle, ConsentStatus.ACTIVE);

    // Sync bank transactions automatically upon OTP verification
    const syncResult = await AaService.simulateAaDataSync(userId, consent.fipId || 'FIP-SBI-001');

    res.status(200).json({
      status: 'ACTIVE',
      consentHandle: consent.consentHandle,
      syncedTransactions: syncResult.ingest_summary?.count || 9,
      message: 'Account Aggregator Consent verified and bank statements fetched successfully.'
    });
  } catch (error) {
    next(error);
  }
});

// Initiate AA Consent Handle
router.post('/consent/initiate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, fipId, dataRangeStart, dataRangeEnd } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }
    const result = await AaService.initiateConsent({ userId, fipId, dataRangeStart, dataRangeEnd });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// Update AA Consent Status
router.patch('/consent/:handle/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { handle } = req.params;
    const { status } = req.body;
    if (!status || !Object.values(ConsentStatus).includes(status)) {
      return res.status(400).json({ error: 'Valid consent status is required' });
    }
    const result = await AaService.updateConsentStatus(handle, status as ConsentStatus);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// Ingest Custom Raw / Parsed Transactions
router.post('/transactions/ingest', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, transactions } = req.body;
    if (!userId || !Array.isArray(transactions)) {
      return res.status(400).json({ error: 'userId and transactions array are required' });
    }
    const result = await AaService.ingestTransactions({ userId, transactions });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// Simulate Full Mock Account Aggregator Integration Flow
router.post('/aa/simulate-sync', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, fipId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }
    const result = await AaService.simulateAaDataSync(userId, fipId || 'FIP-SBI-001');
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// Get User Transactions from SQLite DB
router.get('/transactions/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const result = await AaService.getUserTransactions(userId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// Create Single Transaction / Expense in SQLite DB
router.post('/transactions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, amount, txnType, narration, category, balanceAfter } = req.body;
    if (!userId || !amount || !narration) {
      return res.status(400).json({ error: 'userId, amount, and narration are required' });
    }
    const result = await AaService.createTransaction({
      userId,
      amount: Number(amount),
      txnType: txnType || 'DEBIT',
      narration,
      category,
      balanceAfter: balanceAfter ? Number(balanceAfter) : undefined
    });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// Delete Transaction by ID from SQLite DB
router.delete('/transactions/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const result = await AaService.deleteTransaction(id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
