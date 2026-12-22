const INDIAN_MERCHANT_CATEGORIES: Array<{ keywords: string[]; category: string }> = [
  { keywords: ['SALARY', 'PAYROLL', 'REIMBURSEMENT', 'INCOME'], category: 'Salary' },
  { keywords: ['ZOMATO', 'SWIGGY', 'DOMINOS', 'RESTAURANT', 'DINER', 'FOOD'], category: 'Food & Dining' },
  { keywords: ['EBILL', 'ELECTRICITY', 'WATER', 'BESCOM', 'AIRTEL', 'JIO', 'UTILITY'], category: 'Utilities' },
  { keywords: ['RENT', 'LANDLORD', 'HOUSING', 'LEASE'], category: 'Rent & Housing' },
  { keywords: ['LIC', 'HDFC LIFE', 'EMI', 'FINANCE', 'LOAN', 'CREDIT CARD', 'PAYTM POSTPAID'], category: 'Existing EMI & Finance' },
  { keywords: ['AMAZON', 'FLIPKART', 'MYNTRA', 'RETAIL', 'STORE', 'MART'], category: 'Shopping & Retail' },
  { keywords: ['MUTUAL FUND', 'ZERODHA', 'GROWW', 'SIP', 'INVESTMENT', 'STOCKS'], category: 'Investments' },
  { keywords: ['ATM', 'CASH WITHDRAWAL', 'SELF TRANSFER'], category: 'Cash & Transfers' }
];

export function categorizeNarration(narration: string): string {
  const upper = narration.toUpperCase();
  for (const group of INDIAN_MERCHANT_CATEGORIES) {
    if (group.keywords.some((kw) => upper.includes(kw))) {
      return group.category;
    }
  }
  return 'General & Discretionary';
}
