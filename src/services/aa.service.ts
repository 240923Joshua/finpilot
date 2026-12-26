import { PrismaClient } from '@prisma/client';
import { ConsentStatus, TxnType, TxnSource } from '../types/enums';
import { InitiateConsentDto, IngestTransactionsDto } from '../dtos/aa.dto';
import { categorizeNarration } from '../utils/categorizer';
import crypto from 'crypto';

const prisma = new PrismaClient();

export class AaService {
  /**
   * Initiates an Account Aggregator Consent Request
   */
  static async initiateConsent(dto: InitiateConsentDto) {
    const consentHandle = `AA-HANDLE-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

    try {
      const consent = await prisma.aaConsent.create({
        data: {
          userId: dto.userId,
          consentHandle,
          fipId: dto.fipId || 'FIP-MOCK-BANK',
          status: ConsentStatus.PENDING,
          dataRangeStart: dto.dataRangeStart ? new Date(dto.dataRangeStart) : new Date(Date.now() - 180 * 86400000),
          dataRangeEnd: dto.dataRangeEnd ? new Date(dto.dataRangeEnd) : new Date(),
        },
      });
      return consent;
    } catch (error: any) {
      console.warn('[AaService.initiateConsent Fallback]:', error.message);
      return {
        id: 'consent-mock-' + Date.now(),
        userId: dto.userId,
        consentHandle,
        fipId: dto.fipId || 'FIP-MOCK-BANK',
        status: ConsentStatus.PENDING,
        createdAt: new Date()
      };
    }
  }

  /**
   * Transitions AA Consent Handle State (State Machine)
   */
  static async updateConsentStatus(consentHandle: string, status: ConsentStatus) {
    try {
      const updated = await prisma.aaConsent.update({
        where: { consentHandle },
        data: { status },
      });
      return updated;
    } catch (error: any) {
      console.warn('[AaService.updateConsentStatus Fallback]:', error.message);
      return { consentHandle, status };
    }
  }

  /**
   * Ingests, categorizes, and logs bank statement transactions
   */
  static async ingestTransactions(dto: IngestTransactionsDto) {
    const createdRecords: any[] = [];

    for (const item of dto.transactions) {
      const category = item.category || categorizeNarration(item.narration);

      try {
        const record = await prisma.transaction.create({
          data: {
            userId: dto.userId,
            accountId: item.accountId || 'ACC-MOCK-001',
            txnDate: new Date(item.txnDate),
            amount: item.amount,
            txnType: item.txnType === 'CREDIT' ? TxnType.CREDIT : TxnType.DEBIT,
            narration: item.narration,
            category,
            balanceAfter: item.balanceAfter || null,
            source: item.source || TxnSource.AA_FEED,
          },
        });
        createdRecords.push(record);
      } catch (error: any) {
        console.warn('[AaService.ingestTransactions Item Fallback]:', error.message);
        createdRecords.push({
          id: 'txn-mock-' + Date.now(),
          userId: dto.userId,
          amount: item.amount,
          txnType: item.txnType,
          narration: item.narration,
          category
        });
      }
    }

    return {
      count: createdRecords.length,
      user_id: dto.userId,
      ingested: createdRecords,
    };
  }

  /**
   * Mocks a complete Account Aggregator FIP payload fetch and auto-ingestion
   */
  static async simulateAaDataSync(userId: string, fipId: string) {
    // 1. Create Consent
    const consent = await this.initiateConsent({ userId, fipId });

    // 2. Transition State PENDING -> ACTIVE
    await this.updateConsentStatus(consent.consentHandle, ConsentStatus.ACTIVE);

    // 3. Look up user's declared income and clear prior AA_FEED rows to avoid duplicates
    let monthlyIncome = 35000;
    try {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user?.declaredIncome && Number(user.declaredIncome) > 0) {
        monthlyIncome = Number(user.declaredIncome);
      }
      await prisma.transaction.deleteMany({
        where: { userId, source: TxnSource.AA_FEED },
      });
    } catch (error: any) {
      console.warn('[AaService.simulateAaDataSync Cleanup Fallback]:', error.message);
    }

    // 4. Generate 6-month transactions anchored to the current date
    const now = new Date();
    const mockTxns: Array<{
      txnDate: string;
      amount: number;
      txnType: 'CREDIT' | 'DEBIT';
      narration: string;
      balanceAfter: number;
    }> = [];

    let runningBalance = Math.round(monthlyIncome * 0.4);
    const rentAmt = Math.round(monthlyIncome * 0.28);
    const emiAmt = Math.round(monthlyIncome * 0.10);
    const utilityAmt = Math.round(monthlyIncome * 0.05);
    const sipAmt = Math.round(monthlyIncome * 0.06);

    for (let offset = 5; offset >= 0; offset--) {
      const baseMonth = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const yr = baseMonth.getFullYear();
      const mo = baseMonth.getMonth();
      const monthLabel = baseMonth.toLocaleDateString('en-US', { month: 'short' });
      const diningAmt = Math.round(monthlyIncome * (0.04 + ((5 - offset) % 3) * 0.015));

      const makeIso = (day: number, hour: number) => {
        const maxDay = offset === 0 ? Math.min(day, now.getDate()) : day;
        return new Date(yr, mo, Math.max(1, maxDay), hour, 0, 0).toISOString();
      };

      runningBalance += monthlyIncome;
      mockTxns.push({
        txnDate: makeIso(1, 10),
        amount: monthlyIncome,
        txnType: 'CREDIT',
        narration: `NEFT-SALARY-CREDIT (${monthLabel})`,
        balanceAfter: runningBalance,
      });

      runningBalance = Math.max(0, runningBalance - rentAmt);
      mockTxns.push({
        txnDate: makeIso(3, 14),
        amount: rentAmt,
        txnType: 'DEBIT',
        narration: `UPI/RENT/HOUSING (${monthLabel})`,
        balanceAfter: runningBalance,
      });

      runningBalance = Math.max(0, runningBalance - utilityAmt);
      mockTxns.push({
        txnDate: makeIso(5, 18),
        amount: utilityAmt,
        txnType: 'DEBIT',
        narration: `BESCOM ELECTRICITY & UTILITIES (${monthLabel})`,
        balanceAfter: runningBalance,
      });

      runningBalance = Math.max(0, runningBalance - diningAmt);
      mockTxns.push({
        txnDate: makeIso(7, 19),
        amount: diningAmt,
        txnType: 'DEBIT',
        narration: `SWIGGY FOOD ORDER (${monthLabel})`,
        balanceAfter: runningBalance,
      });

      runningBalance = Math.max(0, runningBalance - emiAmt);
      mockTxns.push({
        txnDate: makeIso(10, 11),
        amount: emiAmt,
        txnType: 'DEBIT',
        narration: `HDFC FINANCE EMI (${monthLabel})`,
        balanceAfter: runningBalance,
      });

      runningBalance = Math.max(0, runningBalance - sipAmt);
      mockTxns.push({
        txnDate: makeIso(15, 12),
        amount: sipAmt,
        txnType: 'DEBIT',
        narration: `MUTUAL FUND SIP GROWW (${monthLabel})`,
        balanceAfter: runningBalance,
      });
    }

    // 5. Ingest and Categorize
    const ingested = await this.ingestTransactions({ userId, transactions: mockTxns });

    return {
      consent_handle: consent.consentHandle,
      status: ConsentStatus.ACTIVE,
      ingest_summary: ingested,
    };
  }

  /**
   * Retrieves all logged transactions for a user from SQLite DB
   */
  static async getUserTransactions(userId: string) {
    try {
      return await prisma.transaction.findMany({
        where: { userId },
        orderBy: { txnDate: 'desc' }
      });
    } catch (error: any) {
      console.warn('[AaService.getUserTransactions Fallback]:', error.message);
      return [];
    }
  }

  /**
   * Creates a single expense / transaction record in SQLite DB
   */
  static async createTransaction(dto: {
    userId: string;
    amount: number;
    txnType: 'CREDIT' | 'DEBIT';
    narration: string;
    category?: string;
    balanceAfter?: number;
  }) {
    const category = dto.category || categorizeNarration(dto.narration);
    try {
      return await prisma.transaction.create({
        data: {
          userId: dto.userId,
          amount: dto.amount,
          txnType: dto.txnType === 'CREDIT' ? TxnType.CREDIT : TxnType.DEBIT,
          narration: dto.narration,
          category,
          balanceAfter: dto.balanceAfter || null,
          txnDate: new Date(),
          source: TxnSource.AA_FEED
        }
      });
    } catch (error: any) {
      console.warn('[AaService.createTransaction Fallback]:', error.message);
      return {
        id: 'txn-mock-' + Date.now(),
        userId: dto.userId,
        amount: dto.amount,
        txnType: dto.txnType,
        narration: dto.narration,
        category,
        txnDate: new Date()
      };
    }
  }

  /**
   * Deletes a transaction by ID from SQLite DB
   */
  static async deleteTransaction(id: string) {
    try {
      return await prisma.transaction.delete({ where: { id } });
    } catch (error: any) {
      console.warn('[AaService.deleteTransaction Fallback]:', error.message);
      return { id };
    }
  }
}

