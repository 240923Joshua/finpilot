import os
import shutil
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def create_documents():
    # 1. Resolve Document paths
    user_home = os.path.expanduser("~")
    onedrive_docs = os.path.join(user_home, "OneDrive", "Documents", "finpilot_testdoc")
    local_docs = os.path.join(user_home, "Documents", "finpilot_testdoc")
    project_docs = os.path.join("c:\\finpilot", "finpilot_testdoc")

    target_dirs = [onedrive_docs, project_docs]
    if os.path.exists(os.path.join(user_home, "Documents")):
        target_dirs.append(local_docs)

    for d in target_dirs:
        os.makedirs(d, exist_ok=True)

    primary_dir = onedrive_docs

    # =========================================================================
    # 1. SBI_Salary_Statement_6Months.csv
    # =========================================================================
    sbi_csv_path = os.path.join(primary_dir, "SBI_Salary_Statement_6Months.csv")
    sbi_csv_content = """Date,Narration,Type,Amount,Balance
2026-01-01,NEFT-TATA CONSULTANCY-SALARY,CREDIT,45000,45000
2026-01-03,UPI/RENT/LANDLORD PAYMENT,DEBIT,10000,35000
2026-01-05,BESCOM ELECTRICITY BILL,DEBIT,1800,33200
2026-01-08,MORE SUPERMARKET GROCERIES,DEBIT,5200,28000
2026-01-10,HDFC BANK LOAN EMI,DEBIT,3500,24500
2026-01-15,MUTUAL FUND SIP GROWW,DEBIT,3000,21500
2026-01-22,SWIGGY & DINING OUT,DEBIT,2400,19100
2026-02-01,NEFT-TATA CONSULTANCY-SALARY,CREDIT,45000,64100
2026-02-03,UPI/RENT/LANDLORD PAYMENT,DEBIT,10000,54100
2026-02-06,BESCOM ELECTRICITY BILL,DEBIT,1750,52350
2026-02-09,RELIANCE SMART GROCERIES,DEBIT,5400,46950
2026-02-10,HDFC BANK LOAN EMI,DEBIT,3500,43450
2026-02-15,MUTUAL FUND SIP GROWW,DEBIT,3000,40450
2026-02-20,ZOMATO FOOD & DINING,DEBIT,2100,38350
2026-03-01,NEFT-TATA CONSULTANCY-SALARY,CREDIT,45000,83350
2026-03-03,UPI/RENT/LANDLORD PAYMENT,DEBIT,10000,73350
2026-03-05,BESCOM ELECTRICITY BILL,DEBIT,1900,71450
2026-03-08,NILGIRIS GROCERY & HOUSEHOLD,DEBIT,5600,65850
2026-03-10,HDFC BANK LOAN EMI,DEBIT,3500,62350
2026-03-15,MUTUAL FUND SIP GROWW,DEBIT,3000,59350
2026-03-22,WEEKEND DINING & MOVIE,DEBIT,2800,56550
2026-04-01,NEFT-TATA CONSULTANCY-SALARY,CREDIT,45000,101550
2026-04-03,UPI/RENT/LANDLORD PAYMENT,DEBIT,10000,91550
2026-04-06,BESCOM ELECTRICITY BILL,DEBIT,1650,89900
2026-04-10,HDFC BANK LOAN EMI,DEBIT,3500,86400
2026-04-12,DMART GROCERIES & PROVISIONS,DEBIT,5100,81300
2026-05-01,NEFT-TATA CONSULTANCY-SALARY,CREDIT,48000,129300
2026-05-03,UPI/RENT/LANDLORD PAYMENT,DEBIT,10000,119300
2026-05-10,HDFC BANK LOAN EMI,DEBIT,3500,115800
2026-05-14,APOLLO PHARMACY & MEDICAL,DEBIT,2200,113600
2026-06-01,NEFT-TATA CONSULTANCY-SALARY,CREDIT,48000,161600
2026-06-03,UPI/RENT/LANDLORD PAYMENT,DEBIT,10000,151600
2026-06-10,HDFC BANK LOAN EMI,DEBIT,3500,148100
2026-06-15,MORE SUPERMARKET GROCERIES,DEBIT,5800,142300
"""
    with open(sbi_csv_path, "w", encoding="utf-8") as f:
        f.write(sbi_csv_content.strip())

    # =========================================================================
    # 2. HDFC_Prime_Salary_Statement.csv
    # =========================================================================
    hdfc_csv_path = os.path.join(primary_dir, "HDFC_Prime_Salary_Statement.csv")
    hdfc_csv_content = """Date,Narration,Type,Amount,Balance
2026-01-01,MONTHLY SALARY INFOSYS LTD,CREDIT,65000,65000
2026-01-04,HOUSE RENT TRANSFER TO OWNER,DEBIT,15000,50000
2026-01-07,ELECTRICITY & WATER UTILITIES,DEBIT,2500,47500
2026-01-12,NATURES BASKET GROCERIES,DEBIT,6500,41000
2026-01-20,ZERODHA INDEX EQUITY SIP,DEBIT,10000,31000
2026-02-01,MONTHLY SALARY INFOSYS LTD,CREDIT,65000,96000
2026-02-04,HOUSE RENT TRANSFER TO OWNER,DEBIT,15000,81000
2026-02-10,GROCERY SUPERSTORE EXPENSE,DEBIT,6200,74800
2026-02-18,ZERODHA INDEX EQUITY SIP,DEBIT,10000,64800
2026-03-01,MONTHLY SALARY INFOSYS LTD,CREDIT,65000,129800
2026-03-04,HOUSE RENT TRANSFER TO OWNER,DEBIT,15000,114800
2026-03-08,ELECTRICITY & BROADBAND BILL,DEBIT,2400,112400
2026-03-15,GROCERIES & ESSENTIALS,DEBIT,6800,105600
2026-03-25,ZERODHA INDEX EQUITY SIP,DEBIT,10000,95600
2026-04-01,MONTHLY SALARY INFOSYS LTD,CREDIT,70000,165600
2026-04-04,HOUSE RENT TRANSFER TO OWNER,DEBIT,15000,150600
2026-04-10,GROCERY STORE INVOICE,DEBIT,6300,144300
2026-04-20,ZERODHA INDEX EQUITY SIP,DEBIT,10000,134300
"""
    with open(hdfc_csv_path, "w", encoding="utf-8") as f:
        f.write(hdfc_csv_content.strip())

    # =========================================================================
    # 3. Kotak_Merchant_UPI_Passbook.csv (Small Business / Tailor)
    # =========================================================================
    kotak_csv_path = os.path.join(primary_dir, "Kotak_Merchant_UPI_Passbook.csv")
    kotak_csv_content = """Date,Narration,Type,Amount,Balance
2026-03-01,UPI QR CUSTOMER STITCHING PAYMENT,CREDIT,3500,15500
2026-03-02,UPI QR SUIT ALTERATION CHARGE,CREDIT,1800,17300
2026-03-03,FABRIC WHOLESALE SUPPLIER PURCHASE,DEBIT,4500,12800
2026-03-05,UPI QR BRIDAL BLOUSE ORDER,CREDIT,4200,17000
2026-03-07,SEWING MACHINE MAINTENANCE SERVICE,DEBIT,1200,15800
2026-03-10,COMMERCIAL WORKSHOP RENT,DEBIT,6000,9800
2026-03-12,UPI QR UNIFORM STITCHING PAYMENT,CREDIT,5500,15300
2026-03-15,ELECTRICITY BILL COMMERCIAL,DEBIT,1400,13900
2026-03-18,THREAD & BUTTON ACCESSORY SUPPLIES,DEBIT,1100,12800
2026-03-22,UPI QR CUSTOM DRESS ORDER,CREDIT,3800,16600
2026-03-28,UPI QR CURTAIN STITCHING WORK,CREDIT,2900,19500
2026-04-01,UPI QR MENS SUIT FITTING PAYMENT,CREDIT,4500,24000
2026-04-05,COMMERCIAL WORKSHOP RENT,DEBIT,6000,18000
2026-04-10,FABRIC WHOLESALE SUPPLIER PURCHASE,DEBIT,5200,12800
2026-04-15,UPI QR SCHOOL UNIFORM BULK PAYMENT,CREDIT,8500,21300
"""
    with open(kotak_csv_path, "w", encoding="utf-8") as f:
        f.write(kotak_csv_content.strip())

    # =========================================================================
    # 4. Bank_Statement_Official_Audit_Format.txt
    # =========================================================================
    txt_path = os.path.join(primary_dir, "Bank_Statement_Official_Audit_Format.txt")
    txt_content = """===============================================================================
STATE BANK OF INDIA - OFFICIAL ELECTRONIC ACCOUNT STATEMENT
===============================================================================
Account Holder Name : Ravi Kumar
Account Number      : 30981234567
Account Type        : Savings Bank Account (Regular)
IFSC Code           : SBIN0001234
Branch              : Anna Salai, Chennai, Tamil Nadu - 600017
Statement Period    : 01-Jan-2026 to 30-Jun-2026
Currency            : INR (Indian Rupee)
===============================================================================

DATE        NARRATION                                 TYPE       AMOUNT (INR)
-------------------------------------------------------------------------------
2026-01-01  NEFT-TATA CONSULTANCY-SALARY CREDIT       CREDIT     45,000.00
2026-01-03  UPI/RENT PAYMENT TO LANDLORD              DEBIT      10,000.00
2026-01-05  BESCOM ELECTRICITY BILL PAID              DEBIT       1,800.00
2026-01-08  MORE SUPERMARKET GROCERY BILL             DEBIT       5,200.00
2026-01-10  HDFC BANK PERSONAL LOAN EMI               DEBIT       3,500.00
2026-01-15  MUTUAL FUND SIP WEALTH INVESTMENT         DEBIT       3,000.00
2026-01-22  SWIGGY RESTAURANT DINING EXPENSE          DEBIT       2,400.00

2026-02-01  NEFT-TATA CONSULTANCY-SALARY CREDIT       CREDIT     45,000.00
2026-02-03  UPI/RENT PAYMENT TO LANDLORD              DEBIT      10,000.00
2026-02-06  BESCOM ELECTRICITY UTILITIES              DEBIT       1,750.00
2026-02-09  RELIANCE FRESH PROVISIONS                 DEBIT       5,400.00
2026-02-10  HDFC BANK PERSONAL LOAN EMI               DEBIT       3,500.00
2026-02-15  MUTUAL FUND SIP WEALTH INVESTMENT         DEBIT       3,000.00
2026-02-20  ZOMATO WEEKEND DINING OUT                 DEBIT       2,100.00

2026-03-01  NEFT-TATA CONSULTANCY-SALARY CREDIT       CREDIT     45,000.00
2026-03-03  UPI/RENT PAYMENT TO LANDLORD              DEBIT      10,000.00
2026-03-05  BESCOM ELECTRICITY UTILITIES              DEBIT       1,900.00
2026-03-08  NILGIRIS GROCERY & ESSENTIALS             DEBIT       5,600.00
2026-03-10  HDFC BANK PERSONAL LOAN EMI               DEBIT       3,500.00
2026-03-15  MUTUAL FUND SIP WEALTH INVESTMENT         DEBIT       3,000.00
2026-03-22  WEEKEND DINING & ENTERTAINMENT            DEBIT       2,800.00

2026-04-01  NEFT-TATA CONSULTANCY-SALARY CREDIT       CREDIT     45,000.00
2026-04-03  UPI/RENT PAYMENT TO LANDLORD              DEBIT      10,000.00
2026-04-06  BESCOM ELECTRICITY UTILITIES              DEBIT       1,650.00
2026-04-10  HDFC BANK PERSONAL LOAN EMI               DEBIT       3,500.00
2026-04-12  DMART GROCERY & HOUSEHOLD SUPPLIES        DEBIT       5,100.00

2026-05-01  NEFT-TATA CONSULTANCY-SALARY CREDIT       CREDIT     48,000.00
2026-05-03  UPI/RENT PAYMENT TO LANDLORD              DEBIT      10,000.00
2026-05-10  HDFC BANK PERSONAL LOAN EMI               DEBIT       3,500.00
2026-05-14  APOLLO PHARMACY HEALTHCARE EXPENSE        DEBIT       2,200.00

2026-06-01  NEFT-TATA CONSULTANCY-SALARY CREDIT       CREDIT     48,000.00
2026-06-03  UPI/RENT PAYMENT TO LANDLORD              DEBIT      10,000.00
2026-06-10  HDFC BANK PERSONAL LOAN EMI               DEBIT       3,500.00
2026-06-15  MORE SUPERMARKET GROCERY EXPENSE          DEBIT       5,800.00
-------------------------------------------------------------------------------
CLOSING BALANCE AS OF 30-JUN-2026: INR 1,42,300.00
END OF STATEMENT - VERIFIED SECURE DIGITAL EXPORT
===============================================================================
"""
    with open(txt_path, "w", encoding="utf-8") as f:
        f.write(txt_content.strip())

    # =========================================================================
    # 5. Aadhaar_KYC_Verification_Sample.txt
    # =========================================================================
    aadhaar_path = os.path.join(primary_dir, "Aadhaar_KYC_Verification_Sample.txt")
    aadhaar_content = """GOVERNMENT OF INDIA - UNIQUE IDENTIFICATION AUTHORITY OF INDIA (UIDAI)
AADHAAR VERIFICATION RECORD
===============================================================================
Aadhaar Number : XXXX-XXXX-4912
Full Name      : Ravi Kumar
Father's Name  : Sundararajan Kumar
Date of Birth  : 15-Jun-1995
Gender         : Male
Address        : No. 12, Anna Salai, T. Nagar, Chennai, Tamil Nadu - 600017
Phone Number   : +91 98765 43210
KYC Status     : VERIFIED & BIOMETRICALLY LINKED
Issue Date     : 10-Jan-2016
===============================================================================
"""
    with open(aadhaar_path, "w", encoding="utf-8") as f:
        f.write(aadhaar_content.strip())

    # =========================================================================
    # 6. PAN_Card_Verification_Sample.txt
    # =========================================================================
    pan_path = os.path.join(primary_dir, "PAN_Card_Verification_Sample.txt")
    pan_content = """INCOME TAX DEPARTMENT - GOVERNMENT OF INDIA
PERMANENT ACCOUNT NUMBER (PAN) CARD VERIFICATION
===============================================================================
PAN Number     : ABCPK1234L
Name           : RAVI KUMAR
Father's Name  : SUNDARARAJAN KUMAR
Date of Birth  : 15/06/1995
Category       : Individual
Tax Status     : Active & Operative with Aadhaar Linking
Issuing Branch : Chennai Central Income Tax Assessment Ward 4(1)
===============================================================================
"""
    with open(pan_path, "w", encoding="utf-8") as f:
        f.write(pan_content.strip())

    # =========================================================================
    # 7. Generate Real Official Styled PDF: SBI_Salary_Statement_6Months.pdf
    # =========================================================================
    pdf_path = os.path.join(primary_dir, "SBI_Salary_Statement_6Months.pdf")
    doc = SimpleDocTemplate(pdf_path, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=16,
        leading=20,
        textColor=colors.HexColor('#1e3a8a'),
        fontName='Helvetica-Bold'
    )
    subtitle_style = ParagraphStyle(
        'DocSub',
        parent=styles['Normal'],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#64748b')
    )
    cell_style = ParagraphStyle(
        'Cell',
        parent=styles['Normal'],
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#1e293b')
    )
    header_cell_style = ParagraphStyle(
        'HeaderCell',
        parent=styles['Normal'],
        fontSize=8,
        leading=10,
        textColor=colors.white,
        fontName='Helvetica-Bold'
    )

    story = []
    story.append(Paragraph("STATE BANK OF INDIA", title_style))
    story.append(Paragraph("Official Electronic Customer Account Statement & Transaction Log", subtitle_style))
    story.append(Spacer(1, 12))

    meta_data = [
        [Paragraph("<b>Account Holder:</b> Ravi Kumar", cell_style), Paragraph("<b>Account Number:</b> 30981234567", cell_style)],
        [Paragraph("<b>Account Type:</b> Regular Savings Bank", cell_style), Paragraph("<b>IFSC Code:</b> SBIN0001234", cell_style)],
        [Paragraph("<b>Branch:</b> Anna Salai, Chennai, TN", cell_style), Paragraph("<b>Period:</b> 01-Jan-2026 to 30-Jun-2026", cell_style)],
    ]
    meta_table = Table(meta_data, colWidths=[270, 270])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    headers = [
        Paragraph("Txn Date", header_cell_style),
        Paragraph("Narration / Description", header_cell_style),
        Paragraph("Type", header_cell_style),
        Paragraph("Amount (INR)", header_cell_style),
        Paragraph("Balance", header_cell_style)
    ]
    table_data = [headers]

    raw_txns = [
        ("2026-01-01", "NEFT-TATA CONSULTANCY-SALARY", "CREDIT", "45,000.00", "45,000.00"),
        ("2026-01-03", "UPI/RENT/LANDLORD PAYMENT", "DEBIT", "10,000.00", "35,000.00"),
        ("2026-01-05", "BESCOM ELECTRICITY BILL", "DEBIT", "1,800.00", "33,200.00"),
        ("2026-01-08", "MORE SUPERMARKET GROCERIES", "DEBIT", "5,200.00", "28,000.00"),
        ("2026-01-10", "HDFC BANK LOAN EMI", "DEBIT", "3,500.00", "24,500.00"),
        ("2026-01-15", "MUTUAL FUND SIP GROWW", "DEBIT", "3,000.00", "21,500.00"),
        ("2026-01-22", "SWIGGY & DINING OUT", "DEBIT", "2,400.00", "19,100.00"),
        ("2026-02-01", "NEFT-TATA CONSULTANCY-SALARY", "CREDIT", "45,000.00", "64,100.00"),
        ("2026-02-03", "UPI/RENT/LANDLORD PAYMENT", "DEBIT", "10,000.00", "54,100.00"),
        ("2026-02-06", "BESCOM ELECTRICITY BILL", "DEBIT", "1,750.00", "52,350.00"),
        ("2026-02-09", "RELIANCE SMART GROCERIES", "DEBIT", "5,400.00", "46,950.00"),
        ("2026-02-10", "HDFC BANK LOAN EMI", "DEBIT", "3,500.00", "43,450.00"),
        ("2026-02-15", "MUTUAL FUND SIP GROWW", "DEBIT", "3,000.00", "40,450.00"),
        ("2026-03-01", "NEFT-TATA CONSULTANCY-SALARY", "CREDIT", "45,000.00", "83,350.00"),
        ("2026-03-03", "UPI/RENT/LANDLORD PAYMENT", "DEBIT", "10,000.00", "73,350.00"),
        ("2026-03-05", "BESCOM ELECTRICITY BILL", "DEBIT", "1,900.00", "71,450.00"),
        ("2026-03-08", "NILGIRIS GROCERY & HOUSEHOLD", "DEBIT", "5,600.00", "65,850.00"),
        ("2026-03-10", "HDFC BANK LOAN EMI", "DEBIT", "3,500.00", "62,350.00"),
        ("2026-03-22", "WEEKEND DINING & MOVIE", "DEBIT", "2,800.00", "56,550.00"),
        ("2026-04-01", "NEFT-TATA CONSULTANCY-SALARY", "CREDIT", "45,000.00", "101,550.00"),
        ("2026-04-03", "UPI/RENT/LANDLORD PAYMENT", "DEBIT", "10,000.00", "91,550.00"),
        ("2026-04-10", "HDFC BANK LOAN EMI", "DEBIT", "3,500.00", "86,400.00"),
        ("2026-05-01", "NEFT-TATA CONSULTANCY-SALARY", "CREDIT", "48,000.00", "129,300.00"),
        ("2026-05-03", "UPI/RENT/LANDLORD PAYMENT", "DEBIT", "10,000.00", "119,300.00"),
        ("2026-05-10", "HDFC BANK LOAN EMI", "DEBIT", "3,500.00", "115,800.00"),
        ("2026-06-01", "NEFT-TATA CONSULTANCY-SALARY", "CREDIT", "48,000.00", "161,600.00"),
        ("2026-06-03", "UPI/RENT/LANDLORD PAYMENT", "DEBIT", "10,000.00", "151,600.00"),
        ("2026-06-10", "HDFC BANK LOAN EMI", "DEBIT", "3,500.00", "148,100.00"),
        ("2026-06-15", "MORE SUPERMARKET GROCERIES", "DEBIT", "5,800.00", "142,300.00")
    ]

    for d, narr, ttype, amt, bal in raw_txns:
        color_tag = "#16a34a" if ttype == "CREDIT" else "#dc2626"
        table_data.append([
            Paragraph(d, cell_style),
            Paragraph(narr, cell_style),
            Paragraph(f"<font color='{color_tag}'><b>{ttype}</b></font>", cell_style),
            Paragraph(f"INR {amt}", cell_style),
            Paragraph(f"INR {bal}", cell_style)
        ])

    table = Table(table_data, colWidths=[70, 210, 60, 100, 100])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1e3a8a')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
    ]))
    story.append(table)
    story.append(Spacer(1, 14))
    story.append(Paragraph("<b>Certified Closing Liquidity Balance:</b> INR 1,42,300.00 | System Generated Bank Statement", subtitle_style))

    doc.build(story)

    # =========================================================================
    # 8. README Guide
    # =========================================================================
    readme_path = os.path.join(primary_dir, "README_TEST_DOCS.txt")
    readme_content = """===============================================================================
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
"""
    with open(readme_path, "w", encoding="utf-8") as f:
        f.write(readme_content.strip())

    # =========================================================================
    # Synchronize to all target directories
    # =========================================================================
    files_to_sync = [
        "SBI_Salary_Statement_6Months.pdf",
        "SBI_Salary_Statement_6Months.csv",
        "HDFC_Prime_Salary_Statement.csv",
        "Kotak_Merchant_UPI_Passbook.csv",
        "Bank_Statement_Official_Audit_Format.txt",
        "Aadhaar_KYC_Verification_Sample.txt",
        "PAN_Card_Verification_Sample.txt",
        "README_TEST_DOCS.txt"
    ]

    for d in target_dirs:
        if d != primary_dir:
            for fname in files_to_sync:
                src = os.path.join(primary_dir, fname)
                dst = os.path.join(d, fname)
                shutil.copy2(src, dst)

    print(f"Successfully generated all test documents across {len(target_dirs)} locations:")
    for d in target_dirs:
        print(f" -> {d}")

if __name__ == "__main__":
    create_documents()
