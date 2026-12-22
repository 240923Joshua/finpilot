import { ConsentStatus, TxnType, TxnSource } from '../types/enums';

export interface InitiateConsentDto {
  userId: string;
  fipId: string;
  dataRangeStart?: string;
  dataRangeEnd?: string;
}

export interface IngestTransactionItem {
  accountId?: string;
  txnDate: string;
  amount: number;
  txnType: 'CREDIT' | 'DEBIT';
  narration: string;
  category?: string;
  balanceAfter?: number;
  source?: 'AA_FEED' | 'PDF_PARSED';
}

export interface IngestTransactionsDto {
  userId: string;
  transactions: IngestTransactionItem[];
}
