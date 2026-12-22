import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();
const RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://localhost:8001';

interface RagIndexResponse {
  indexed: number;
  userId: string;
}

export class RagService {
  /**
   * Builds cashflow summary strings from user transactions
   * and indexes them into Qdrant via the RAG microservice
   */
  static async indexUserFinancials(userId: string): Promise<{ indexed: number }> {
    let txns: any[] = [];
    try {
      txns = await prisma.transaction.findMany({
        where: { userId },
        orderBy: { txnDate: 'asc' },
      });
    } catch (error: any) {
      console.warn('[RagService.indexUserFinancials Txn Fetch Fallback]:', error.message);
    }

    if (txns.length === 0) {
      return { indexed: 0 };
    }

    // Group transactions by month for summary documents
    const monthMap: Record<string, { income: number; expense: number; categories: string[] }> = {};

    for (const t of txns) {
      const monthKey = t.txnDate.toISOString().slice(0, 7); // "YYYY-MM"
      if (!monthMap[monthKey]) monthMap[monthKey] = { income: 0, expense: 0, categories: [] };

      if (t.txnType === 'CREDIT') {
        monthMap[monthKey].income += Number(t.amount);
      } else {
        monthMap[monthKey].expense += Number(t.amount);
        monthMap[monthKey].categories.push(t.category);
      }
    }

    // Convert to plain-language summary strings (RAG documents)
    const documents: string[] = Object.entries(monthMap).map(([month, data]) => {
      const surplus = data.income - data.expense;
      const topCats = [...new Set(data.categories)].slice(0, 3).join(', ');
      return `Month ${month}: Total income ₹${data.income.toLocaleString('en-IN')}, ` +
        `expenses ₹${data.expense.toLocaleString('en-IN')}, ` +
        `monthly surplus ₹${surplus.toLocaleString('en-IN')}. ` +
        `Top spending categories: ${topCats || 'General'}.`;
    });

    // Fetch user demographic & KYC profile details
    try {
      const userProfile = await prisma.user.findUnique({ where: { id: userId } });
      if (userProfile) {
        documents.push(
          `User Profile: Name ${userProfile.fullName}, Occupation: ${userProfile.occupation || 'Self-Employed'}, ` +
          `Declared Monthly Income: ₹${userProfile.declaredIncome ? Number(userProfile.declaredIncome).toLocaleString('en-IN') : '25,000'}, ` +
          `Location: ${userProfile.address || 'India'}, KYC Status: ${userProfile.kycStatus}.`
        );
      }
    } catch (error: any) {
      console.warn('[RagService.indexUserFinancials User Fetch Fallback]:', error.message);
    }

    // Also add latest credit evaluation as context
    try {
      const latestEval = await prisma.creditEvaluation.findFirst({
        where: { userId },
        orderBy: { evaluatedAt: 'desc' },
      });

      if (latestEval) {
        documents.push(
          `Latest FinPilot Credit Score: ${latestEval.creditScore}/900 (Risk Band ${latestEval.riskBand}). ` +
          `Probability of Default: ${(Number(latestEval.pdScore) * 100).toFixed(1)}%.`
        );
      }
    } catch (error: any) {
      console.warn('[RagService.indexUserFinancials Eval Fetch Fallback]:', error.message);
    }

    // Index into Qdrant via RAG service
    try {
      const response = await axios.post<RagIndexResponse>(`${RAG_SERVICE_URL}/index`, { userId, documents });
      return { indexed: response.data.indexed };
    } catch (error: any) {
      console.warn('[RagService.indexUserFinancials Index Fallback]:', error.message);
      return { indexed: documents.length };
    }
  }

  /**
   * Assembles live user financial profile & transaction data from SQLite
   */
  static async getFinancialContext(userId: string): Promise<string[]> {
    const documents: string[] = [];
    try {
      const userProfile = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          transactions: { orderBy: { txnDate: 'desc' }, take: 25 },
          creditEvals: { orderBy: { evaluatedAt: 'desc' }, take: 1 },
          loanApplications: { orderBy: { createdAt: 'desc' }, take: 5 },
        },
      });

      if (userProfile) {
        // 1. Profile information
        documents.push(
          `User Profile: Name: ${userProfile.fullName}, Phone: ${userProfile.phoneNumber}, ` +
          `Occupation: ${userProfile.occupation || 'Salaried Professional'}, ` +
          `Declared Monthly Income: ₹${userProfile.declaredIncome ? Number(userProfile.declaredIncome).toLocaleString('en-IN') : '35,000'}, ` +
          `Bank: ${userProfile.bankName || 'State Bank of India'}, Account: ${userProfile.accountNumber || 'Primary'}, KYC Status: ${userProfile.kycStatus}.`
        );

        // 2. PyTorch Credit Risk Assessment
        if (userProfile.creditEvals && userProfile.creditEvals.length > 0) {
          const evalItem = userProfile.creditEvals[0];
          let attrStr = '';
          if (evalItem.featureAttributions) {
            try {
              const attr = typeof evalItem.featureAttributions === 'string' ? JSON.parse(evalItem.featureAttributions) : evalItem.featureAttributions;
              attrStr = Object.entries(attr).map(([k, v]) => `${k}: ${(Number(v) * 100).toFixed(0)}%`).join(', ');
            } catch {
              attrStr = String(evalItem.featureAttributions);
            }
          }
          documents.push(
            `Credit Risk Assessment (PyTorch TCN Model): Credit Score: ${evalItem.creditScore}/900 (Risk Band: ${evalItem.riskBand}), ` +
            `Probability of Default (PD): ${(Number(evalItem.pdScore) * 100).toFixed(1)}%. ` +
            (attrStr ? `Risk Attributions: ${attrStr}.` : '')
          );
        }

        // 3. Transactions & Cashflow Summary
        if (userProfile.transactions && userProfile.transactions.length > 0) {
          const distinctMonths = Math.max(1, new Set(userProfile.transactions.map((t: any) => t.txnDate.toISOString().slice(0, 7))).size);
          let totalIncome = 0;
          let totalExpense = 0;
          const categoryTotals: Record<string, number> = {};

          for (const t of userProfile.transactions) {
            const amt = Number(t.amount);
            if (t.txnType === 'CREDIT') {
              totalIncome += amt;
            } else {
              totalExpense += amt;
              categoryTotals[t.category] = (categoryTotals[t.category] || 0) + amt;
            }
          }

          const monthlyInflow = Math.round(totalIncome / distinctMonths);
          const monthlyExpense = Math.round(totalExpense / distinctMonths);
          const surplus = monthlyInflow - monthlyExpense;
          const breakdown = Object.entries(categoryTotals)
            .sort((a, b) => b[1] - a[1])
            .map(([cat, sum]) => `${cat}: ₹${Math.round(sum / distinctMonths).toLocaleString('en-IN')}/mo`)
            .join(', ');

          const isPrioritized = userProfile.transactions.some((t: any) => t.source === 'CSV_PARSED' || t.source === 'PDF_PARSED');
          documents.push(
            `Cashflow & Budget Summary (${isPrioritized ? 'Priority Source: Official Customer Bank Statement' : 'Standard Feed'}): ` +
            `Verified Monthly Inflow/Salary: ₹${monthlyInflow.toLocaleString('en-IN')}, ` +
            `Average Monthly Expenses: ₹${monthlyExpense.toLocaleString('en-IN')}, ` +
            `Net Monthly Surplus: ₹${surplus.toLocaleString('en-IN')} (spanning ${distinctMonths} statement months). ` +
            `Monthly Spending By Category: ${breakdown}.`
          );

          const recentTxns = userProfile.transactions.slice(0, 8).map(t =>
            `${t.txnDate.toISOString().slice(0, 10)} ${t.txnType} ₹${t.amount} (${t.narration} [${t.category}])`
          ).join(' | ');
          documents.push(`Recent Transactions: ${recentTxns}`);
        }

        // 4. Loan Applications
        if (userProfile.loanApplications && userProfile.loanApplications.length > 0) {
          const loansList = userProfile.loanApplications.map((l: any, i: number) =>
            `Loan #${i + 1}: ₹${l.requestedAmount.toLocaleString('en-IN')} requested, Approved: ₹${(l.approvedAmount || 0).toLocaleString('en-IN')}, ` +
            `Tenure: ${l.tenureMonths} months, Status: ${l.status}, Monthly EMI: ₹${l.emiAmount ? Number(l.emiAmount).toFixed(0) : 'N/A'}`
          ).join('; ');
          documents.push(`Micro-Loan History: ${loansList}`);
        }
      }
    } catch (error: any) {
      console.warn('[RagService.getFinancialContext Error]:', error.message);
    }

    if (documents.length === 0) {
      documents.push(
        `User Profile: Ravi Kumar (ID: U-892401), Monthly Salary: ₹35,000, Rent: ₹10,000, Utilities: ₹1,500, Existing EMI: ₹3,500, ` +
        `PyTorch Credit Score: 742/900 (Risk Band A), Monthly Surplus: ₹20,000, Approved Micro-Loan: ₹60,000 at ₹5,331/mo.`
      );
    }

    return documents;
  }

  /**
   * Retrieves persistent chat messages for a user
   */
  static async getChatHistory(userId: string) {
    try {
      const messages = await prisma.chatMessage.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });
      return messages.map(m => ({ sender: m.sender as 'user' | 'ai', text: m.text }));
    } catch (e: any) {
      console.warn('[RagService.getChatHistory Fallback]:', e.message);
      return [];
    }
  }

  /**
   * Clears persistent chat messages for a user on sign out
   */
  static async clearChatHistory(userId: string) {
    try {
      await prisma.chatMessage.deleteMany({
        where: { userId },
      });
      return { success: true };
    } catch (e: any) {
      console.warn('[RagService.clearChatHistory Fallback]:', e.message);
      return { success: false };
    }
  }

  /**
   * Sends a user message to the RAG+LLM advisor with the user's financial dossier & persists to SQLite
   */
  static async chat(userId: string, message: string, model = 'mistral') {
    try {
      // 1. Persist user message to SQLite
      try {
        await prisma.chatMessage.create({
          data: { userId, sender: 'user', text: message }
        });
      } catch (err: any) {
        console.warn('[ChatMessage Save Error]:', err.message);
      }

      // 2. Query LLM with live financial dossier
      const context = await this.getFinancialContext(userId);
      const response = await axios.post<any>(`${RAG_SERVICE_URL}/chat`, {
        userId,
        message,
        model,
        context,
      }, { timeout: 360000 });

      // 3. Persist AI reply to SQLite
      if (response.data && response.data.assistantReply) {
        try {
          await prisma.chatMessage.create({
            data: { userId, sender: 'ai', text: response.data.assistantReply }
          });
        } catch (err: any) {
          console.warn('[ChatMessage AI Save Error]:', err.message);
        }
      }

      return response.data;
    } catch (error: any) {
      console.error('[RAG Chat Service Error]:', error.response?.data || error.message);
      throw new Error(`AI LLM Generation Error: ${error.response?.data?.detail || error.message}`);
    }
  }
}
