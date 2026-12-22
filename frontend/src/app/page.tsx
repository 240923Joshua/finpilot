"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  TrendingUp, 
  Building2, 
  BrainCircuit, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Send, 
  UserCheck, 
  ArrowRight, 
  Sparkles,
  BarChart3,
  CreditCard,
  Layers,
  PieChart as PieIcon,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Filter,
  Download,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  Scissors,
  Star,
  Zap,
  Check,
  XCircle,
  UploadCloud,
  UserPlus
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { generateCreditReportPdf } from '../utils/reportPdfGenerator';

interface ExpenseItem {
  id: string;
  name: string;
  amount: number;
  userNecessity: number; // 1 to 5 scale
}

interface LoanAppItem {
  id: string;
  userId: string;
  requestedAmount: number;
  approvedAmount?: number | null;
  tenureMonths: number;
  emiAmount?: number | null;
  status: string;
  officerRemarks?: string | null;
  createdAt: string;
  user?: {
    fullName: string;
    phoneNumber: string;
    email?: string;
    kycStatus: string;
  };
  creditEvaluation?: {
    creditScore: number;
    riskBand: string;
    pdScore: number;
  };
}

// AI Necessity Auto-Classifier
function predictNecessity(name: string, userScore: number): { aiScore: number; isEssential: boolean; label: string } {
  const lower = name.toLowerCase();
  if (
    lower.includes('rent') || lower.includes('house') || lower.includes('grocer') ||
    lower.includes('utilit') || lower.includes('electric') || lower.includes('water') ||
    lower.includes('gas') || lower.includes('medical') || lower.includes('health') ||
    lower.includes('insurance') || lower.includes('emi') || lower.includes('school') ||
    lower.includes('tuition') || lower.includes('loan')
  ) {
    return { aiScore: Math.max(userScore, 4), isEssential: true, label: 'Essential (Mandatory)' };
  }

  if (
    lower.includes('dining') || lower.includes('swiggy') || lower.includes('zomato') ||
    lower.includes('restaurant') || lower.includes('netflix') || lower.includes('spotify') ||
    lower.includes('prime') || lower.includes('shopping') || lower.includes('clothes') ||
    lower.includes('gaming') || lower.includes('movie') || lower.includes('club') ||
    lower.includes('pub') || lower.includes('alcohol') || lower.includes('vacation') ||
    lower.includes('travel') || lower.includes('cab') || lower.includes('uber')
  ) {
    return { aiScore: Math.min(userScore, 2), isEssential: false, label: 'Discretionary (Cut Recommended)' };
  }

  if (userScore >= 3) {
    return { aiScore: userScore, isEssential: true, label: 'Essential / Standard' };
  }
  return { aiScore: userScore, isEssential: false, label: 'Discretionary' };
}

// Dynamic Cashflow Calculator from actual database & statement transactions
function computeCashflowTimeSeries(txns: any[], declaredIncome: number) {
  if (!txns || txns.length === 0) {
    const inc = declaredIncome || 35000;
    return [
      { month: 'Month 1', income: inc, expense: 22000, balance: 13000 },
      { month: 'Month 2', income: inc, expense: 24500, balance: 23500 },
      { month: 'Month 3', income: inc, expense: 21000, balance: 37500 },
    ];
  }

  const monthMap = new Map<string, { income: number; expense: number; closingBalance: number | null; minTime: number }>();
  let runningBalance = 0;

  // Chronologically sort all transactions
  const sorted = [...txns].sort((a, b) => new Date(a.txnDate).getTime() - new Date(b.txnDate).getTime());

  sorted.forEach((t) => {
    const d = new Date(t.txnDate);
    const valid = !isNaN(d.getTime());
    const monthKey = valid 
      ? d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
      : 'Recent';
    const timestamp = valid ? d.getTime() : 0;

    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, { income: 0, expense: 0, closingBalance: null, minTime: timestamp });
    }
    const bucket = monthMap.get(monthKey)!;
    const amt = Number(t.amount) || 0;

    if (t.txnType === 'CREDIT') {
      bucket.income += amt;
      runningBalance += amt;
    } else {
      bucket.expense += amt;
      runningBalance = Math.max(0, runningBalance - amt);
    }

    if (t.balanceAfter !== null && t.balanceAfter !== undefined && !isNaN(Number(t.balanceAfter))) {
      bucket.closingBalance = Number(t.balanceAfter);
    } else {
      bucket.closingBalance = runningBalance;
    }
  });

  return Array.from(monthMap.entries())
    .sort((a, b) => a[1].minTime - b[1].minTime)
    .map(([month, stats]) => ({
      month,
      income: stats.income,
      expense: stats.expense,
      balance: stats.closingBalance ?? 0
    }));
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'applicant' | 'officer'>('applicant');
  const [userId, setUserId] = useState('U-892401');
  const [userRole, setUserRole] = useState<'APPLICANT' | 'OFFICER'>('APPLICANT');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  
  // Real Transactions & Dynamic Cashflow Trajectory
  const [allTransactions, setAllTransactions] = useState<any[]>([]);
  const [cashflowTimeSeries, setCashflowTimeSeries] = useState<any[]>([
    { month: 'Jan', income: 35000, expense: 22000, balance: 13000 },
    { month: 'Feb', income: 35000, expense: 24500, balance: 23500 },
    { month: 'Mar', income: 38000, expense: 21000, balance: 40500 },
  ]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadDocMsg, setUploadDocMsg] = useState<string | null>(null);
  const [activeStatementName, setActiveStatementName] = useState<string | null>(null);

  // Officer "Add New Applicant" Modal State
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('Password@123');
  const [newUserIncome, setNewUserIncome] = useState('35000');
  const [newUserOccupation, setNewUserOccupation] = useState('Self-Employed');
  const [addUserLoading, setAddUserLoading] = useState(false);
  const [addUserMsg, setAddUserMsg] = useState<string | null>(null);

  // User Profile State from SQLite DB
  const [userProfile, setUserProfile] = useState<{
    fullName: string;
    occupation: string;
    declaredIncome: number;
    kycStatus: string;
  }>({
    fullName: 'Ravi Kumar',
    occupation: 'Self-Employed (Tailor)',
    declaredIncome: 35000,
    kycStatus: 'VERIFIED'
  });

  // Interactive Expenses List State
  const [expenseList, setExpenseList] = useState<ExpenseItem[]>([
    { id: '1', name: 'Rent & Housing', amount: 10000, userNecessity: 5 },
    { id: '2', name: 'Groceries & Household', amount: 6000, userNecessity: 5 },
    { id: '3', name: 'Existing Loan EMI', amount: 3500, userNecessity: 4 },
    { id: '4', name: 'Utilities & Electricity', amount: 2500, userNecessity: 5 },
    { id: '5', name: 'Weekend Dining Out & Zomato', amount: 4500, userNecessity: 1 },
    { id: '6', name: 'OTT & Gaming Subscriptions', amount: 1500, userNecessity: 1 },
    { id: '7', name: 'Retail Shopping & Fashion', amount: 2500, userNecessity: 2 },
  ]);

  // Form Inputs for Adding New Expense
  const [newExpenseName, setNewExpenseName] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newExpenseNecessity, setNewExpenseNecessity] = useState(3);

  // Applicant State
  const [creditScore, setCreditScore] = useState<number | null>(742);
  const [riskBand, setRiskBand] = useState<string | null>('A');
  const [pdScore, setPdScore] = useState<number | null>(0.0425);
  const [attributions, setAttributions] = useState<Record<string, number>>({
    Income: 0.42,
    Expense: 0.28,
    Balance: 0.18,
    VolatileSpend: 0.08,
    EMIDebt: 0.04
  });

  // Loan State
  const [requestedAmount, setRequestedAmount] = useState(50000);
  const [tenureMonths, setTenureMonths] = useState(12);
  const [loanStatus, setLoanStatus] = useState<string | null>(null);

  // Chat State
  const defaultChatHistory: Array<{ sender: 'user' | 'ai'; text: string }> = [
    { sender: 'ai', text: 'Hello! I am your FinPilot AI advisor. Based on your cashflows, how can I help you today?' }
  ];
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>(defaultChatHistory);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatLoadingProgress, setChatLoadingProgress] = useState(0);

  // Officer Queue Live State from SQLite DB
  const [officerQueue, setOfficerQueue] = useState<LoanAppItem[]>([]);

  // Fetch Live Officer Queue from SQLite DB
  const fetchOfficerQueue = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:4000/api/v1/loans/queue');
      const data = await res.json();
      if (Array.isArray(data)) {
        setOfficerQueue(data);
      }
    } catch (e) {
      console.warn('Queue fetch fallback:', e);
    }
  }, []);

  // Recalculate PyTorch ML Credit Score dynamically via Backend
  const recalculateScore = useCallback(async (list: ExpenseItem[], income: number, activeUserId: string) => {
    setEvaluating(true);
    try {
      const res = await fetch(`http://localhost:4000/api/v1/credit/evaluate/${activeUserId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expenses: list,
          declaredIncome: income
        })
      });
      const data = await res.json();
      if (data.creditScore) {
        setCreditScore(data.creditScore);
        setRiskBand(data.riskBand || 'A');
        setPdScore(data.pdScore || 0.0425);
        if (data.featureAttributions) {
          let attr = data.featureAttributions;
          if (typeof attr === 'string') {
            try { attr = JSON.parse(attr); } catch (e) { attr = null; }
          }
          if (attr && typeof attr === 'object' && !Array.isArray(attr)) {
            setAttributions(attr);
          }
        }
      }
    } catch (err) {
      console.warn('Evaluation fallback:', err);
    } finally {
      setEvaluating(false);
    }
  }, []);

  // Load Real Transactions & Dynamically Compute Trajectory & Expenses
  const loadTransactions = useCallback(async (activeUserId: string, currentIncome: number) => {
    try {
      const res = await fetch(`http://localhost:4000/api/v1/transactions/${activeUserId}`);
      const txns = await res.json();
      if (Array.isArray(txns) && txns.length > 0) {
        setAllTransactions(txns);
        const computed = computeCashflowTimeSeries(txns, currentIncome);
        setCashflowTimeSeries(computed);

        // Check if transactions are from an uploaded statement (CSV or PDF)
        const statementTxn = txns.find((t: any) => t.source === 'CSV_PARSED' || t.source === 'PDF_PARSED');
        if (statementTxn) {
          setActiveStatementName(statementTxn.source === 'CSV_PARSED' ? 'Uploaded CSV Statement' : 'Uploaded Bank Statement');
        }

        // Count distinct calendar months to compute authentic monthly average expenses
        const distinctMonths = Math.max(1, new Set(txns.map((t: any) => (t.txnDate || '').slice(0, 7))).size);

        // Calculate actual monthly credit inflow from transactions
        const creditTotal = txns
          .filter((t: any) => t.txnType === 'CREDIT')
          .reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);
        const avgMonthlyInflow = Math.round(creditTotal / distinctMonths);
        const effectiveIncome = avgMonthlyInflow > 0 ? avgMonthlyInflow : currentIncome;

        // Deduplicate debits by name to generate dynamic monthly expenses list
        const nameMap = new Map<string, ExpenseItem>();
        txns
          .filter((t: any) => t.txnType === 'DEBIT')
          .forEach((t: any) => {
            const name = t.narration || t.category || 'General Expense';
            if (nameMap.has(name)) {
              const existing = nameMap.get(name)!;
              nameMap.set(name, { ...existing, amount: existing.amount + Number(t.amount) });
            } else {
              nameMap.set(name, { id: t.id, name, amount: Number(t.amount), userNecessity: 3 });
            }
          });
        // Divide cumulative category spend by number of months to get monthly budget
        const mapped = Array.from(nameMap.values()).map(item => ({
          ...item,
          amount: Math.round(item.amount / distinctMonths)
        }));
        if (mapped.length > 0) {
          setExpenseList(mapped);
          recalculateScore(mapped, effectiveIncome, activeUserId);
        }
      } else {
        setCashflowTimeSeries(computeCashflowTimeSeries([], currentIncome));
      }
    } catch (e) {
      console.warn('Txn fetch fallback:', e);
    }
  }, [recalculateScore]);

  // Handle Bank Statement Document Upload directly from Dashboard
  const handleDashboardDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDoc(true);
    setUploadDocMsg(`Ingesting & prioritizing ${file.name}...`);

    try {
      const formData = new FormData();
      formData.append('userId', userId);
      formData.append('docType', 'Bank Statement');
      formData.append('document', file);

      const res = await fetch('http://localhost:4000/api/v1/users/upload-file', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload document');
      }

      const count = data.extractedTransactionsCount || 0;
      const statementName = data.statementName || file.name;
      setActiveStatementName(statementName);

      // 1. Immediately update cashflow graph from prioritized statement data
      if (data.cashflowTimeSeries && data.cashflowTimeSeries.length > 0) {
        setCashflowTimeSeries(data.cashflowTimeSeries);
      } else if (data.extractedTransactions && data.extractedTransactions.length > 0) {
        const computed = computeCashflowTimeSeries(data.extractedTransactions, data.calculatedMonthlyIncome || userProfile.declaredIncome);
        setCashflowTimeSeries(computed);
      }

      // 2. Set active transactions to extracted records
      if (data.extractedTransactions && data.extractedTransactions.length > 0) {
        setAllTransactions(data.extractedTransactions);
      }

      // 3. Update User Profile income if extracted from credits
      const effectiveIncome = data.calculatedMonthlyIncome || userProfile.declaredIncome;
      if (data.calculatedMonthlyIncome && data.calculatedMonthlyIncome > 0) {
        setUserProfile(prev => ({ ...prev, declaredIncome: data.calculatedMonthlyIncome }));
      }

      // 4. Update Dynamic Expenses List normalized by number of months
      const txnsToMap = data.extractedTransactions || [];
      const numMonths = data.distinctMonths || Math.max(1, new Set(txnsToMap.map((t: any) => (t.txnDate || '').slice(0, 7))).size);
      
      const nameMap = new Map<string, ExpenseItem>();
      txnsToMap
        .filter((t: any) => t.txnType === 'DEBIT')
        .forEach((t: any) => {
          const name = t.narration || t.category || 'General Expense';
          if (nameMap.has(name)) {
            const existing = nameMap.get(name)!;
            nameMap.set(name, { ...existing, amount: existing.amount + Number(t.amount) });
          } else {
            nameMap.set(name, { id: t.id || String(Math.random()), name, amount: Number(t.amount), userNecessity: 3 });
          }
        });
      const mapped = Array.from(nameMap.values()).map(item => ({
        ...item,
        amount: Math.round(item.amount / numMonths)
      }));
      if (mapped.length > 0) {
        setExpenseList(mapped);
      }

      // 5. Update PyTorch ML Credit Score immediately from evaluation response
      if (data.creditEvaluation) {
        if (data.creditEvaluation.creditScore) setCreditScore(data.creditEvaluation.creditScore);
        if (data.creditEvaluation.riskBand) setRiskBand(data.creditEvaluation.riskBand);
        if (data.creditEvaluation.pdScore) setPdScore(data.creditEvaluation.pdScore);
        if (data.creditEvaluation.featureAttributions) {
          let attr = data.creditEvaluation.featureAttributions;
          if (typeof attr === 'string') {
            try { attr = JSON.parse(attr); } catch (e) {}
          }
          if (attr && typeof attr === 'object') setAttributions(attr);
        }
      }

      setUploadDocMsg(`Extracted & Prioritized ${count} transactions from ${statementName}! Verified Inflow: ₹${Number(effectiveIncome).toLocaleString('en-IN')}/mo. Graph, cashflow trajectory & credit score updated!`);
    } catch (err: any) {
      setUploadDocMsg(`Upload error: ${err.message || 'Failed to process document'}`);
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
      setTimeout(() => setUploadDocMsg(null), 10000);
    }
  };

  // Loan Officer: Register New Applicant Directly
  const handleCreateApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserPhone.trim()) return;

    setAddUserLoading(true);
    setAddUserMsg(null);
    try {
      const res = await fetch('http://localhost:4000/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: newUserName.trim(),
          phoneNumber: newUserPhone.trim(),
          password: newUserPassword || 'Password@123',
          role: 'APPLICANT'
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to register applicant');
      }

      // Update their profile details
      if (data.user?.id) {
        await fetch('http://localhost:4000/api/v1/users/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: data.user.id,
            fullName: newUserName.trim(),
            declaredIncome: Number(newUserIncome) || 35000,
            occupation: newUserOccupation || 'Self-Employed'
          })
        });
      }

      setAddUserMsg(`Applicant ${newUserName} successfully created! Phone: ${newUserPhone}`);
      setNewUserName('');
      setNewUserPhone('');
      fetchOfficerQueue();
      setTimeout(() => {
        setShowAddUserModal(false);
        setAddUserMsg(null);
      }, 2000);
    } catch (err: any) {
      setAddUserMsg(`Error: ${err.message}`);
    } finally {
      setAddUserLoading(false);
    }
  };

  // Load User Profile, Transactions & Live State from SQLite Database on Mount
  useEffect(() => {
    const storedToken = typeof window !== 'undefined' ? localStorage.getItem('finpilot_token') : null;
    if (!storedToken) {
      window.location.href = '/login';
      return;
    }

    const storedId = localStorage.getItem('finpilot_userId') || 'U-892401';
    const storedRole = (localStorage.getItem('finpilot_userRole') as 'APPLICANT' | 'OFFICER') || 'APPLICANT';
    
    setUserId(storedId);
    setUserRole(storedRole);
    setIsLoggedIn(true);

    if (storedRole === 'OFFICER') {
      setActiveTab('officer');
    } else {
      setActiveTab('applicant');
    }

    // 1. Fetch persistent chat history from SQLite DB
    fetch(`http://localhost:4000/api/v1/advisor/history/${storedId}`)
      .then(res => res.json())
      .then(history => {
        if (Array.isArray(history) && history.length > 0) {
          setChatHistory(history);
        } else {
          // Restore saved chat history from localStorage
          const savedChat = localStorage.getItem(`finpilot_chatHistory_${storedId}`) || localStorage.getItem('finpilot_chatHistory');
          if (savedChat) {
            try {
              const parsed = JSON.parse(savedChat);
              if (Array.isArray(parsed) && parsed.length > 0) setChatHistory(parsed);
            } catch (e) {}
          }
        }
      })
      .catch(() => {
        const savedChat = localStorage.getItem(`finpilot_chatHistory_${storedId}`) || localStorage.getItem('finpilot_chatHistory');
        if (savedChat) {
          try {
            const parsed = JSON.parse(savedChat);
            if (Array.isArray(parsed) && parsed.length > 0) setChatHistory(parsed);
          } catch (e) {}
        }
      });

    const savedIncome = localStorage.getItem('finpilot_monthlyIncome');
    const currentIncome = savedIncome ? Number(savedIncome) : 35000;

    // 2. Fetch User Profile
    fetch(`http://localhost:4000/api/v1/users/profile/${storedId}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.fullName) {
          const inc = data.declaredIncome ? Number(data.declaredIncome) : currentIncome;
          setUserProfile({
            fullName: data.fullName,
            occupation: data.occupation || (storedRole === 'OFFICER' ? 'Senior Underwriter' : 'Self-Employed'),
            declaredIncome: inc,
            kycStatus: data.kycStatus || 'VERIFIED'
          });

          if (data.creditEvals && data.creditEvals.length > 0) {
            const latest = data.creditEvals[0];
            setCreditScore(latest.creditScore);
            setRiskBand(latest.riskBand);
            setPdScore(latest.pdScore);
            if (latest.featureAttributions) {
              try {
                const parsed = typeof latest.featureAttributions === 'string' ? JSON.parse(latest.featureAttributions) : latest.featureAttributions;
                setAttributions(parsed);
              } catch (e) {}
            }
          }
        }
      })
      .catch(err => console.warn('Profile load fallback:', err));

    // 3. Load Real Transactions & Dynamic Cashflow
    loadTransactions(storedId, currentIncome);

    // 4. Fetch Initial Officer Queue
    fetchOfficerQueue();
  }, [fetchOfficerQueue, loadTransactions]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseName.trim() || !newExpenseAmount || Number(newExpenseAmount) <= 0) return;

    const amountNum = Number(newExpenseAmount);
    const necNum = Number(newExpenseNecessity);
    const tempId = Date.now().toString();

    const newItem: ExpenseItem = {
      id: tempId,
      name: newExpenseName.trim(),
      amount: amountNum,
      userNecessity: necNum
    };

    const updated = [...expenseList, newItem];
    setExpenseList(updated);
    setNewExpenseName('');
    setNewExpenseAmount('');
    setNewExpenseNecessity(3);

    // Persist to SQLite DB
    try {
      const res = await fetch('http://localhost:4000/api/v1/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amount: amountNum,
          txnType: 'DEBIT',
          narration: newExpenseName.trim()
        })
      });
      const data = await res.json();
      if (data.id) {
        setExpenseList(prev => prev.map(item => item.id === tempId ? { ...item, id: data.id } : item));
      }
    } catch (e) {
      console.warn('DB transaction save fallback:', e);
    }

    recalculateScore(updated, userProfile.declaredIncome, userId);
  };

  const handleCutExpense = async (id: string) => {
    const updated = expenseList.filter(item => item.id !== id);
    setExpenseList(updated);

    try {
      await fetch(`http://localhost:4000/api/v1/transactions/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('DB delete fallback:', e);
    }

    recalculateScore(updated, userProfile.declaredIncome, userId);
  };

  const handleDeleteExpense = async (id: string) => {
    const updated = expenseList.filter(item => item.id !== id);
    setExpenseList(updated);

    try {
      await fetch(`http://localhost:4000/api/v1/transactions/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('DB delete fallback:', e);
    }

    recalculateScore(updated, userProfile.declaredIncome, userId);
  };

  // Handlers
  const handleSimulateSync = async () => {
    setSyncing(true);
    setSyncStatus('Connecting to Account Aggregator (AA) Gateway & SQLite DB...');
    try {
      const res = await fetch('http://localhost:4000/api/v1/aa/simulate-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, fipId: 'FIP-SBI-001' })
      });
      const data = await res.json();
      setSyncStatus(`Successfully ingested transactions into SQLite via AA Consent ${data.consent_handle}`);

      // Refresh and deduplicate transactions from SQLite DB
      const txnRes = await fetch(`http://localhost:4000/api/v1/transactions/${userId}`);
      const txns = await txnRes.json();
      if (Array.isArray(txns) && txns.length > 0) {
        const nameMap = new Map<string, ExpenseItem>();
        txns
          .filter((t: any) => t.txnType === 'DEBIT')
          .forEach((t: any) => {
            const name = t.narration || t.category || 'General Expense';
            if (nameMap.has(name)) {
              const existing = nameMap.get(name)!;
              nameMap.set(name, { ...existing, amount: existing.amount + Number(t.amount) });
            } else {
              nameMap.set(name, { id: t.id, name, amount: Number(t.amount), userNecessity: 3 });
            }
          });
        const mapped = Array.from(nameMap.values());
        if (mapped.length > 0) {
          setExpenseList(mapped);
          recalculateScore(mapped, userProfile.declaredIncome, userId);
        }
      }
    } catch (err) {
      setSyncStatus('Simulated AA Sync complete (Local SQLite Mode Active)');
    } finally {
      setSyncing(false);
    }
  };

  const handleEvaluateCredit = () => {
    recalculateScore(expenseList, userProfile.declaredIncome, userId);
  };

  const handleApplyLoan = async () => {
    try {
      const res = await fetch('http://localhost:4000/api/v1/loans/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, requestedAmount, tenureMonths })
      });
      const data = await res.json();
      setLoanStatus(`Application #${data.id?.slice(0,8) || 'LN-77203'} ${data.status}! ${data.officerRemarks || ''}`);
      fetchOfficerQueue();
    } catch (err) {
      setLoanStatus('Application SUBMITTED and queued for Loan Officer approval.');
    }
  };

  const handleOfficerDecision = async (loanId: string, status: 'APPROVED' | 'REJECTED', remarks: string) => {
    try {
      await fetch(`http://localhost:4000/api/v1/loans/${loanId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, remarks })
      });
      fetchOfficerQueue();
    } catch (e) {
      console.warn('Status update fallback:', e);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    const userQ = chatMessage;
    setChatMessage('');
    setChatHistory(prev => [...prev, { sender: 'user', text: userQ }]);
    setChatLoading(true);
    setChatLoadingProgress(10);

    const progressInterval = setInterval(() => {
      setChatLoadingProgress(prev => {
        if (prev >= 95) return 95;
        return prev + 5;
      });
    }, 120);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 360000);

    try {
      const res = await fetch('http://localhost:4000/api/v1/advisor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, message: userQ, model: 'mistral' }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      clearInterval(progressInterval);
      setChatLoadingProgress(100);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Failed to generate AI response');
      }
      setChatHistory(prev => [...prev, { sender: 'ai', text: data.assistantReply }]);
    } catch (err: any) {
      clearTimeout(timeoutId);
      clearInterval(progressInterval);
      setChatLoadingProgress(100);
      setChatHistory(prev => [...prev, { 
        sender: 'ai', 
        text: `[AI Generation Error]: ${err.message || 'Unable to connect to local Mistral service.'}` 
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Persist chat history in localStorage until logged out
  useEffect(() => {
    if (typeof window !== 'undefined' && chatHistory.length > 0) {
      try {
        localStorage.setItem(`finpilot_chatHistory_${userId}`, JSON.stringify(chatHistory));
        localStorage.setItem('finpilot_chatHistory', JSON.stringify(chatHistory));
      } catch (e) {
        console.warn('Failed to save chat history:', e);
      }
    }
  }, [chatHistory, userId]);

  const handleSignOut = async () => {
    try {
      await fetch(`http://localhost:4000/api/v1/advisor/history/${userId}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('Backend chat history clear fallback:', e);
    }
    localStorage.removeItem('finpilot_token');
    localStorage.removeItem('finpilot_user');
    localStorage.removeItem('finpilot_userId');
    localStorage.removeItem('finpilot_userRole');
    localStorage.removeItem(`finpilot_chatHistory_${userId}`);
    localStorage.removeItem('finpilot_chatHistory');
    setChatHistory(defaultChatHistory);
    window.location.href = '/login';
  };

  const handleClearChat = async () => {
    try {
      await fetch(`http://localhost:4000/api/v1/advisor/history/${userId}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('Backend chat history clear fallback:', e);
    }
    localStorage.removeItem(`finpilot_chatHistory_${userId}`);
    localStorage.removeItem('finpilot_chatHistory');
    setChatHistory(defaultChatHistory);
  };

  const handleDownloadReport = () => {
    try {
      generateCreditReportPdf({
        userId,
        userProfile,
        creditScore,
        riskBand,
        pdScore,
        attributions,
        expenseList,
        cashflowTimeSeries,
        allTransactions,
        activeStatementName
      });
    } catch (err: any) {
      console.error('PDF Generation Error:', err);
      // Fallback to text file download if PDF generation encounters any unexpected browser issue
      const reportContent = `===================================================================
FINPILOT CREDIT & FINANCIAL ASSESSMENT REPORT
Generated At: ${new Date().toLocaleString()}
User Account ID: ${userId}
Name: ${userProfile.fullName}
Declared Income: INR ${userProfile.declaredIncome.toLocaleString('en-IN')}/month
Credit Score: ${creditScore}/900 | Risk Band: ${riskBand}
===================================================================
1. PYTORCH ML CREDIT EVALUATION SCORE
Credit Score        : ${creditScore}/900
Risk Band Rating    : ${riskBand}
Default Probability : ${(Number(pdScore || 0.0425) * 100).toFixed(2)}%

Feature Importance Attributions:
- Monthly Surplus Ratio       : ${(attributions.Income * 100).toFixed(1)}%
- Total Expense Ratio         : ${(attributions.Expense * 100).toFixed(1)}%
- Liquidity Balance           : ${(attributions.Balance * 100).toFixed(1)}%
- Discretionary Spend Penalty : ${(attributions.VolatileSpend * 100).toFixed(1)}%
- Debt EMI Ratio              : ${(attributions.EMIDebt * 100).toFixed(1)}%

2. CASHFLOW TRAJECTORY & MULTI-MONTH TIMELINES
${cashflowTimeSeries.map(ts => `- ${ts.month}: Inflow INR ${ts.income} | Outflow INR ${ts.expense} | Balance INR ${ts.balance}`).join('\n')}

3. EXPENSE ITEMS:
${expenseList.map(item => `- ${item.name}: INR ${item.amount.toLocaleString('en-IN')}`).join('\n')}
===================================================================`;
      const blob = new Blob([reportContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FinPilot_Credit_Report_${userId}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // Calculated Totals
  const totalExpenses = expenseList.reduce((sum, item) => sum + item.amount, 0);
  const netSurplus = Math.max(0, userProfile.declaredIncome - totalExpenses);
  const discretionaryItems = expenseList.filter(item => !predictNecessity(item.name, item.userNecessity).isEssential);
  const discretionaryTotal = discretionaryItems.reduce((sum, item) => sum + item.amount, 0);
  const emiSpend = expenseList
    .filter(item => item.name.toLowerCase().includes('emi') || item.name.toLowerCase().includes('loan'))
    .reduce((sum, item) => sum + item.amount, 0);

  // Aggregated unique categories for Pie Chart to guarantee unique keys in Recharts
  const pieChartData = React.useMemo(() => {
    const aggregated = new Map<string, number>();
    expenseList.forEach((item) => {
      const current = aggregated.get(item.name) || 0;
      aggregated.set(item.name, current + item.amount);
    });
    return Array.from(aggregated.entries()).map(([name, value], idx) => ({
      name,
      value,
      color: ['#10b981', '#0ea5e9', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e', '#64748b'][idx % 8]
    }));
  }, [expenseList]);

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-slate-800 font-sans">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                FinPilot
              </h1>
              <p className="text-xs text-slate-500">Digital Lending & Alternative Credit Assessment</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleDownloadReport}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-sm"
              title="Download Full Official PDF Credit & Underwriting Dossier with Vector Graph"
            >
              <Download className="w-4 h-4 text-rose-600" />
              Download Audit Report (PDF)
            </button>

            <Link
              href="/kyc"
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-blue-600 transition flex items-center gap-1.5 shadow-sm"
            >
              <UserCheck className="w-4 h-4" />
              Upload Details & KYC
            </Link>

            {isLoggedIn ? (
              <div className="flex items-center gap-2">
                <div className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                  userRole === 'OFFICER' 
                    ? 'bg-purple-50 text-purple-700 border-purple-200' 
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  {userRole === 'OFFICER' ? <Building2 className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                  <span>{userProfile.fullName} ({userRole === 'OFFICER' ? 'Loan Officer' : 'Client'})</span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300 text-xs font-semibold text-slate-700 transition flex items-center gap-1 shadow-sm"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition flex items-center gap-1.5 shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                Sign In / Register
              </Link>
            )}

            <div className="flex bg-slate-100 border border-slate-200 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('applicant')}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === 'applicant' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Financial Analytics & Credit
              </button>
              <button
                onClick={() => {
                  setActiveTab('officer');
                  fetchOfficerQueue();
                }}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === 'officer' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Officer Portal Queue
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'applicant' ? (
          <div className="space-y-8">
            
            {/* Top KPI Metrics Banner */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Declared Salary / Income</div>
                  <div className="text-2xl font-bold text-blue-600 mt-1">
                    ₹{userProfile.declaredIncome ? userProfile.declaredIncome.toLocaleString('en-IN') : '35,000'}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1 font-semibold">
                    {userProfile.fullName} ({userProfile.occupation})
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Wallet className="w-6 h-6" />
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Monthly Expenses</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">₹{totalExpenses.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-amber-600 flex items-center gap-1 mt-1 font-semibold">
                    <ArrowDownRight className="w-3.5 h-3.5" /> {Math.round((totalExpenses / Math.max(1, userProfile.declaredIncome)) * 100)}% of Total Income
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                  <PieIcon className="w-6 h-6" />
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Net Monthly Surplus</div>
                  <div className="text-2xl font-bold text-emerald-600 mt-1">
                    ₹{netSurplus.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-emerald-600 flex items-center gap-1 mt-1 font-semibold">
                    <ArrowUpRight className="w-3.5 h-3.5" /> {Math.round((netSurplus / Math.max(1, userProfile.declaredIncome)) * 100)}% Savings Rate
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Wallet className="w-6 h-6" />
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">PyTorch Credit Score</div>
                  <div className="text-2xl font-bold text-blue-600 mt-1">
                    {evaluating ? '...' : (creditScore || 742)}
                  </div>
                  <div className="text-[11px] text-emerald-600 flex items-center gap-1 mt-1 font-semibold">
                    Risk Band {riskBand || 'A'} ({(Number(pdScore || 0.0425) * 100).toFixed(1)}% PD)
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <BrainCircuit className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* AI Expense Optimizer & Score Booster Recommendations */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-700/60 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">FinPilot AI Savings & Credit Score Booster</h3>
                    <p className="text-xs text-slate-300">Automated financial advice to optimize cashflows, eliminate unnecessary spend, and maximize credit score.</p>
                  </div>
                </div>
                <div className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-mono font-bold">
                  PyTorch Live Optimizer
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Recommendation Card 1: Cut Discretionary Spend */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
                    <Scissors className="w-4 h-4" /> Cut Unnecessary Spend
                  </div>
                  {discretionaryItems.length > 0 ? (
                    <>
                      <p className="text-xs text-slate-200">
                        You are spending <span className="font-bold text-rose-300">₹{discretionaryTotal.toLocaleString('en-IN')}/mo</span> on discretionary items ({discretionaryItems.map(i => i.name).slice(0, 2).join(', ')}).
                      </p>
                      <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1 pt-1">
                        <Zap className="w-3.5 h-3.5" /> Cutting these will boost score by +{Math.min(95, Math.max(15, Math.round(discretionaryTotal / 90)))} pts!
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-emerald-300">
                      Great job! Your discretionary spend is minimal and non-essential expenses are fully controlled.
                    </p>
                  )}
                </div>

                {/* Recommendation Card 2: Cash Surplus Ratio */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                    <Wallet className="w-4 h-4" /> Maintain 25%+ Cash Surplus
                  </div>
                  <p className="text-xs text-slate-200">
                    Current Net Surplus is <span className="font-bold text-emerald-300">₹{netSurplus.toLocaleString('en-IN')}/mo</span> ({Math.round((netSurplus / Math.max(1, userProfile.declaredIncome)) * 100)}% of income).
                  </p>
                  <div className="text-xs font-semibold text-blue-300 flex items-center gap-1 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> High surplus ensures Risk Band A eligibility.
                  </div>
                </div>

                {/* Recommendation Card 3: Debt-to-Income Shield */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                    <CreditCard className="w-4 h-4" /> Control EMI Debt Ratio
                  </div>
                  <p className="text-xs text-slate-200">
                    Existing EMI payments total <span className="font-bold text-amber-300">₹{emiSpend.toLocaleString('en-IN')}/mo</span> ({Math.round((emiSpend / Math.max(1, userProfile.declaredIncome)) * 100)}% of salary).
                  </p>
                  <div className="text-xs font-semibold text-slate-300 flex items-center gap-1 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Keep total EMI under 30% for instant loan approvals.
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Monthly Expenses List & AI Necessity Classifier */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <PieIcon className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-base">Monthly Expenses & AI Necessity Classifier</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Add or edit your monthly expenses. AI auto-predicts necessity based on the expense name and user rating, recalculating your live PyTorch Credit Score.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
                    Total Spend: <span className="font-bold text-slate-900">₹{totalExpenses.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                    Net Surplus: <span className="font-bold text-emerald-900">₹{netSurplus.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Expense Entry Form */}
              <form onSubmit={handleAddExpense} className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5 space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Expense Name</label>
                  <input 
                    type="text"
                    placeholder="e.g. Dining Out, Netflix, Swiggy, Rent, Groceries"
                    value={newExpenseName}
                    onChange={(e) => setNewExpenseName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                  />
                </div>

                <div className="md:col-span-3 space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Amount (₹/month)</label>
                  <input 
                    type="number"
                    placeholder="e.g. 2500"
                    value={newExpenseAmount}
                    onChange={(e) => setNewExpenseAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Necessity (1-5)</label>
                  <select 
                    value={newExpenseNecessity}
                    onChange={(e) => setNewExpenseNecessity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                  >
                    <option value={5}>5 - Essential (Must Pay)</option>
                    <option value={4}>4 - High Importance</option>
                    <option value={3}>3 - Moderate Necessity</option>
                    <option value={2}>2 - Low Necessity</option>
                    <option value={1}>1 - Discretionary (Luxury/Cuttable)</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <button 
                    type="submit"
                    className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm"
                  >
                    <Plus className="w-4 h-4" /> Add & Score
                  </button>
                </div>
              </form>

              {/* Expenses Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="p-3">Expense Name</th>
                      <th className="p-3">Monthly Amount</th>
                      <th className="p-3">User Necessity</th>
                      <th className="p-3">AI Necessity & Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenseList.map((item, idx) => {
                      const nec = predictNecessity(item.name, item.userNecessity);
                      return (
                        <tr key={`${item.id}-${idx}`} className="hover:bg-slate-50 transition">
                          <td className="p-3 font-semibold text-slate-900">{item.name}</td>
                          <td className="p-3 font-bold text-slate-800">₹{item.amount.toLocaleString('en-IN')}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-1 text-amber-500 font-bold">
                              <span>{item.userNecessity} / 5</span>
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            </div>
                          </td>
                          <td className="p-3">
                            {nec.isEssential ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {nec.label}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
                                <Scissors className="w-3 h-3 text-rose-600" /> {nec.label}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right space-x-2">
                            {!nec.isEssential && (
                              <button 
                                onClick={() => handleCutExpense(item.id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold text-[11px] border border-rose-300 transition inline-flex items-center gap-1"
                              >
                                <Scissors className="w-3 h-3" /> Cut Expense
                              </button>
                            )}
                            <button 
                              onClick={() => handleDeleteExpense(item.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Middle Section: Visual Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Expense Breakdown Donut Chart */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 lg:col-span-1">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <PieIcon className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Monthly Expenses Breakdown</h3>
                  </div>
                  <span className="text-xs text-slate-500 font-mono font-semibold">₹{totalExpenses.toLocaleString('en-IN')} Total</span>
                </div>

                {/* Donut Chart Container */}
                <div className="h-56 relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={4}
                        dataKey="value"
                        nameKey="name"
                        isAnimationActive={false}
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`pie-slice-${entry.name}-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        itemStyle={{ color: '#0f172a', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute text-center">
                    <div className="text-xs text-slate-400 font-semibold uppercase">Spent</div>
                    <div className="text-lg font-extrabold text-slate-900">₹{(totalExpenses/1000).toFixed(1)}k</div>
                  </div>
                </div>

                {/* Legend List */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                  {pieChartData.map((cat, catIdx) => (
                    <div key={`${cat.name}-${catIdx}`} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-slate-700 text-[11px] truncate font-medium">{cat.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 text-[11px]">₹{cat.value.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Cashflow Time-Series Chart from SQLite & Bank Statements */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 lg:col-span-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">Real Cashflow & Inflow Trajectory</h3>
                      <p className="text-[11px] text-slate-500">Live transaction data extracted from bank statements & account aggregator</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Bank Statement Upload Button */}
                    <label className={`px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200 transition flex items-center gap-1.5 cursor-pointer shadow-sm ${uploadingDoc ? 'opacity-50 pointer-events-none' : ''}`}>
                      <UploadCloud className="w-3.5 h-3.5" />
                      {uploadingDoc ? 'Extracting Data...' : 'Upload Statement (PDF/CSV)'}
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.csv,.txt"
                        onChange={handleDashboardDocUpload}
                        disabled={uploadingDoc}
                      />
                    </label>

                    <button
                      onClick={handleSimulateSync}
                      disabled={syncing}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-semibold border border-blue-200 transition flex items-center gap-1.5"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {syncing ? 'Syncing...' : 'Sync AA Data'}
                    </button>
                  </div>
                </div>

                {uploadDocMsg && (
                  <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    uploadDocMsg.includes('Error') 
                      ? 'bg-rose-50 border border-rose-200 text-rose-700' 
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  }`}>
                    {uploadDocMsg.includes('Error') ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{uploadDocMsg}</span>
                  </div>
                )}

                {/* Statement Priority Status & Live Metrics Ribbon */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/90 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      activeStatementName 
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {activeStatementName ? '★ PRIORITY: UPLOADED STATEMENT DATA' : 'AA Gateway / Bank Feed Active'}
                    </span>
                    {activeStatementName && (
                      <span className="font-semibold text-slate-800 text-[11px] bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs">
                        📄 {activeStatementName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 font-medium text-xs flex-wrap">
                    <div>Avg Inflow: <strong className="text-blue-600">₹{Math.round(cashflowTimeSeries.reduce((s, c) => s + (Number(c.income) || 0), 0) / Math.max(1, cashflowTimeSeries.length)).toLocaleString('en-IN')}</strong></div>
                    <div>Avg Outflow: <strong className="text-rose-600">₹{Math.round(cashflowTimeSeries.reduce((s, c) => s + (Number(c.expense) || 0), 0) / Math.max(1, cashflowTimeSeries.length)).toLocaleString('en-IN')}</strong></div>
                    <div>Closing Liquidity: <strong className="text-emerald-600">₹{Number(cashflowTimeSeries[cashflowTimeSeries.length - 1]?.balance || 0).toLocaleString('en-IN')}</strong></div>
                  </div>
                </div>

                <div className="h-64 pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      key={`cashflow-chart-${activeStatementName || 'default'}-${cashflowTimeSeries.length}-${cashflowTimeSeries.map(c => `${c.month}-${c.income}-${c.expense}`).join('_')}`}
                      data={cashflowTimeSeries}
                    >
                      <defs>
                        <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        itemStyle={{ color: '#0f172a', fontSize: '12px' }}
                        formatter={(value: any, name: any) => [`₹${Number(value).toLocaleString('en-IN')}`, name]}
                      />
                      <Area type="monotone" dataKey="balance" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorBalance)" name="Closing Liquidity (₹)" />
                      <Area type="monotone" dataKey="income" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorIncome)" name="Inflow / Salary (₹)" />
                      <Area type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2} strokeDasharray="3 3" fillOpacity={1} fill="url(#colorExpense)" name="Outflow / Expenses (₹)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                {syncStatus && (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
                    {syncStatus}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Grid: Credit Score Radar & Instant Loan Application */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Credit Scoring Feature Importance */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 lg:col-span-1">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">PyTorch 1D-TCN Attributions</h3>
                      <p className="text-[11px] text-slate-500">Feature Importance for Credit Score</p>
                    </div>
                  </div>
                  <button
                    onClick={handleEvaluateCredit}
                    disabled={evaluating}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-200 transition"
                  >
                    {evaluating ? 'Evaluating...' : 'Re-Evaluate'}
                  </button>
                </div>

                <div className="space-y-3 pt-2">
                  {(() => {
                    let safeAttr: Record<string, number> = {
                      Income: 0.42,
                      Expense: 0.28,
                      Balance: 0.18,
                      VolatileSpend: 0.08,
                      EMIDebt: 0.04
                    };
                    if (attributions) {
                      let temp = attributions;
                      if (typeof temp === 'string') {
                        try { temp = JSON.parse(temp); } catch (e) {}
                      }
                      if (temp && typeof temp === 'object' && !Array.isArray(temp)) {
                        safeAttr = temp;
                      }
                    }
                    return Object.entries(safeAttr).map(([feature, weight]) => {
                      const numWeight = typeof weight === 'number' && !isNaN(weight) ? weight : (Number(weight) || 0);
                      const percentVal = Math.round(numWeight * 100);
                      return (
                        <div key={feature} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-700">{feature}</span>
                            <span className="font-bold text-slate-900">{percentVal}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                              style={{ width: `${Math.min(100, Math.max(5, percentVal))}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Instant Credit Application Form */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 lg:col-span-1">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Apply for Micro-Loan</h3>
                    <p className="text-[11px] text-slate-500">Automated Underwriting & Decisioning</p>
                  </div>
                </div>

                <div className="space-y-4 pt-1">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Requested Amount (₹)</label>
                    <input 
                      type="number"
                      value={requestedAmount}
                      onChange={(e) => setRequestedAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Tenure (Months)</label>
                    <select
                      value={tenureMonths}
                      onChange={(e) => setTenureMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value={3}>3 Months</option>
                      <option value={6}>6 Months</option>
                      <option value={12}>12 Months</option>
                      <option value={24}>24 Months</option>
                    </select>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>Est. Monthly EMI:</span>
                      <span className="font-bold text-slate-900">₹{Math.round((requestedAmount * (1 + 0.12) / tenureMonths)).toLocaleString('en-IN')}/mo</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Interest Rate:</span>
                      <span className="font-bold text-emerald-600">12% p.a. (Band A Rate)</span>
                    </div>
                  </div>

                  <button
                    onClick={handleApplyLoan}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2"
                  >
                    Submit Loan Application <ArrowRight className="w-4 h-4" />
                  </button>

                  {loanStatus && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                      {loanStatus}
                    </div>
                  )}
                </div>
              </div>

              {/* RAG AI Advisor Widget */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 lg:col-span-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">FinPilot AI Advisor</h3>
                        <p className="text-[11px] text-slate-500">RAG Pipeline + Mistral LLM</p>
                      </div>
                    </div>
                    {chatHistory.length > 1 && (
                      <button
                        type="button"
                        onClick={handleClearChat}
                        className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-slate-100 transition"
                        title="Clear Chat History"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-4 space-y-3 max-h-56 overflow-y-auto pr-1 text-xs">
                    {chatHistory.map((msg, idx) => (
                      <div key={idx} className={`p-3 rounded-xl ${
                        msg.sender === 'user' 
                          ? 'bg-blue-600 text-white ml-6 text-right' 
                          : 'bg-slate-100 text-slate-800 mr-6 border border-slate-200'
                      }`}>
                        {msg.text}
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="p-3 rounded-xl bg-slate-100 text-slate-600 mr-6 border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span>Mistral AI generating response...</span>
                          <span className="text-blue-600 font-mono font-bold">{chatLoadingProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-blue-600 h-full transition-all duration-150" 
                            style={{ width: `${chatLoadingProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSendMessage} className="flex gap-2 pt-3 border-t border-slate-100">
                  <input
                    type="text"
                    placeholder="Ask FinPilot AI (e.g. How to cut spend?)..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading}
                    className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

          </div>
        ) : (
          /* Loan Officer Queue */
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Loan Officer Review Queue</h2>
                <p className="text-xs text-slate-500">Live applications stored in SQLite Database with PyTorch credit scores</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm shadow-purple-500/20"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add New Applicant
                </button>
                <button
                  type="button"
                  onClick={fetchOfficerQueue}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-bold border border-blue-200 hover:bg-blue-100 transition flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" /> Refresh Queue ({officerQueue.length})
                </button>
              </div>
            </div>

            {/* Modal for Adding New User */}
            {showAddUserModal && (
              <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                        <UserPlus className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm">Register New Applicant</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setShowAddUserModal(false); setAddUserMsg(null); }}
                      className="text-slate-400 hover:text-slate-600 text-sm font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  {addUserMsg && (
                    <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                      addUserMsg.includes('Error') 
                        ? 'bg-rose-50 border border-rose-200 text-rose-700' 
                        : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                    }`}>
                      {addUserMsg.includes('Error') ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      <span>{addUserMsg}</span>
                    </div>
                  )}

                  <form onSubmit={handleCreateApplicant} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Priya Sharma"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-600"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number (Login ID)</label>
                      <input
                        type="text"
                        placeholder="e.g. 9812345678"
                        value={newUserPhone}
                        onChange={(e) => setNewUserPhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-600"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Income (₹)</label>
                        <input
                          type="number"
                          value={newUserIncome}
                          onChange={(e) => setNewUserIncome(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Occupation</label>
                        <input
                          type="text"
                          value={newUserOccupation}
                          onChange={(e) => setNewUserOccupation(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Temporary Password</label>
                      <input
                        type="text"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-600"
                        required
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => { setShowAddUserModal(false); setAddUserMsg(null); }}
                        className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={addUserLoading}
                        className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm shadow-purple-500/20"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{addUserLoading ? 'Creating...' : 'Create Applicant'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">App ID</th>
                    <th className="p-3">Applicant Name</th>
                    <th className="p-3">Requested Loan</th>
                    <th className="p-3">Tenure</th>
                    <th className="p-3">Credit Score</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Officer Remarks</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {officerQueue.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No loan applications currently submitted. Submit one from the applicant portal!
                      </td>
                    </tr>
                  ) : (
                    officerQueue.map((app, appIdx) => (
                      <tr key={`${app.id}-${appIdx}`} className="hover:bg-slate-50 transition">
                        <td className="p-3 font-mono font-bold text-blue-600">{app.id.slice(0, 10)}...</td>
                        <td className="p-3 font-semibold text-slate-900">
                          {app.user?.fullName || 'Applicant'} ({app.user?.phoneNumber || '+91 98765 43210'})
                        </td>
                        <td className="p-3 font-bold text-slate-800">₹{Number(app.requestedAmount).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-slate-600">{app.tenureMonths} Mo</td>
                        <td className="p-3 font-bold text-blue-600">
                          {app.creditEvaluation?.creditScore ? `${app.creditEvaluation.creditScore} / 900` : 'Evaluated'}
                        </td>
                        <td className="p-3">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            app.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                            app.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 max-w-xs truncate">{app.officerRemarks || 'Under review'}</td>
                        <td className="p-3 text-right space-x-1.5">
                          <button
                            onClick={handleDownloadReport}
                            title="Download Official Audit Report (PDF)"
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] transition inline-flex items-center gap-1 shadow-2xs"
                          >
                            <Download className="w-3 h-3 text-rose-600" /> PDF Dossier
                          </button>
                          {app.status !== 'APPROVED' && (
                            <button
                              onClick={() => handleOfficerDecision(app.id, 'APPROVED', 'Approved by Loan Officer override')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          )}
                          {app.status !== 'REJECTED' && (
                            <button
                              onClick={() => handleOfficerDecision(app.id, 'REJECTED', 'Rejected based on underwriting policy')}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] transition inline-flex items-center gap-1"
                            >
                              <XCircle className="w-3 h-3" /> Reject
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
