===============================================================================
FINPILOT SAMPLE TEST DOCUMENTS & OFFICIAL STATEMENTS
===============================================================================
Location: Documents/finpilot_testdoc/

These documents simulate authentic official bank statements and government KYC 
cards to test FinPilot's document parsing, transaction extraction, dynamic 
cashflow graphing, credit scoring, and AI advisor grounding.

FILES INCLUDED:
-------------------------------------------------------------------------------
1. SBI_Salary_Statement_6Months.pdf
   - Format: Real PDF Bank Statement (State Bank of India)
   - Profile: Ravi Kumar (Salary: ₹45,000 to ₹48,000/month from TCS)
   - Transactions: 29 items spanning 6 months (Credits, Rent, Utilities, EMIs)
   - Purpose: Upload to FinPilot Dashboard or KYC page via "Upload Statement (PDF/CSV)"
   - Result: FinPilot extracts transactions, plots 6-month curves, recalculates score.

2. SBI_Salary_Statement_6Months.csv
   - Format: CSV Bank Statement
   - Content: Exact same 6-month statement in standard tabular CSV format.
   - Purpose: Ideal for rapid testing of dynamic AreaChart and Donut Chart.

3. HDFC_Prime_Salary_Statement.csv
   - Format: CSV Bank Statement (HDFC Bank)
   - Profile: Prime Salaried Applicant (₹65,000 - ₹70,000/month from Infosys)
   - Purpose: Simulates a Tier-1 prime borrower with high surplus and investments.

4. Kotak_Merchant_UPI_Passbook.csv
   - Format: CSV Merchant Passbook (Kotak Mahindra Bank)
   - Profile: Self-Employed Tailor / Merchant with daily UPI QR credits & fabric expenses.
   - Purpose: Tests alternative credit evaluation for unbanked/micro-merchants.

5. Bank_Statement_Official_Audit_Format.txt
   - Format: Plain Text Bank Statement
   - Purpose: Demonstrates ASCII / formatted text statement ingestion.

6. Aadhaar_KYC_Verification_Sample.txt
   - Format: Identity Proof Document
   - Purpose: Upload in the KYC Center (Aadhaar Card section).

7. PAN_Card_Verification_Sample.txt
   - Format: Tax Identification Document
   - Purpose: Upload in the KYC Center (PAN Card section).

HOW TO TEST:
-------------------------------------------------------------------------------
1. Open FinPilot at http://localhost:3000/login
2. Sign in as Client (Phone: 9876543210, Pass: Password@123)
3. Under "Real Cashflow & Inflow Trajectory", click:
   "Upload Statement (PDF/CSV)"
4. Browse to your Documents folder -> finpilot_testdoc -> select:
   "SBI_Salary_Statement_6Months.pdf" OR "SBI_Salary_Statement_6Months.csv"
5. Watch the AreaChart render all 6 months of data dynamically, watch the Donut 
   Chart update, and check the PyTorch ML Credit Score update!
6. Open the AI Advisor and ask:
   "What is my monthly salary and rent expense based on my uploaded statement?"
   The GPU Mistral AI will answer with the exact figures from your document!
===============================================================================