export enum UserRole {
  APPLICANT = 'APPLICANT',
  OFFICER = 'OFFICER',
  ADMIN = 'ADMIN',
}

export enum KycStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export enum ConsentStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  REVOKED = 'REVOKED',
}

export enum TxnType {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT',
}

export enum TxnSource {
  AA_FEED = 'AA_FEED',
  PDF_PARSED = 'PDF_PARSED',
}

export enum RiskBand {
  A = 'A',
  B = 'B',
  C = 'C',
  D = 'D',
  E = 'E',
}

export enum LoanStatus {
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  DISBURSED = 'DISBURSED',
}
