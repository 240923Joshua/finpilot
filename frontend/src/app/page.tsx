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
  BarChart,
  Bar,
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
function computeCashflowTimeSeries(txns: any[], declaredIncome: number, currentMonthlyExpense?: number) {
  if (!txns || txns.length === 0) {
    const inc = declaredIncome || 35000;
    const baseExp = currentMonthlyExpense ?? 24500;
    const factors = [0.92, 1.04, 0.96, 1.08, 0.98, 1.0];
    const now = new Date();
    let running = 0;

    return factors.map((factor, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (factors.length - 1 - idx), 1);
      const month = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const expense = Math.round(baseExp * factor);
      running = Math.max(0, running + (inc - expense));
      return {
        month,
        income: inc,
        expense,
        balance: running,
      };
    });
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
  const [cashflowTimeSeries, setCashflowTimeSeries] = useState<any[]>([]);
  const [activePieIndex, setActivePieIndex] = useState<number | null>(null);
  const [cashflowChartType, setCashflowChartType] = useState<'area' | 'bar'>('area');
  const [cashflowRange, setCashflowRange] = useState<'3m' | '6m' | 'all'>('all');
  const [visibleSeries, setVisibleSeries] = useState({
    balance: true,
    income: true,
    expense: true,
  });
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
        setAllTransactions(txns);
        setActiveStatementName(null);

        const distinctMonths = Math.max(1, new Set(txns.map((t: any) => (t.txnDate || '').slice(0, 7))).size);
        const creditTotal = txns
          .filter((t: any) => t.txnType === 'CREDIT')
          .reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);
        const avgMonthlyInflow = Math.round(creditTotal / distinctMonths);
        const effectiveIncome = avgMonthlyInflow > 0 ? avgMonthlyInflow : userProfile.declaredIncome;

        setCashflowTimeSeries(computeCashflowTimeSeries(txns, effectiveIncome));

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
        const mapped = Array.from(nameMap.values()).map(item => ({
          ...item,
          amount: Math.round(item.amount / distinctMonths)
        }));
        if (mapped.length > 0) {
          setExpenseList(mapped);
          recalculateScore(mapped, effectiveIncome, userId);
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
    const total = Array.from(aggregated.values()).reduce((s, v) => s + v, 0) || 1;
    return Array.from(aggregated.entries()).map(([name, value], idx) => ({
      name,
      value,
      percent: Math.round((value / total) * 100),
      color: ['#0f4c3a', '#141815', '#b45309', '#57534e', '#15803d', '#b91c1c', '#78716c', '#a16207'][idx % 8]
    }));
  }, [expenseList]);

  // Dynamic cashflow series anchored to current date & selected range
  const displayCashflowSeries = React.useMemo(() => {
    if (allTransactions.length > 0) {
      const now = new Date();
      const filteredTxns =
        cashflowRange === 'all'
          ? allTransactions
          : allTransactions.filter((t: any) => {
              const d = new Date(t.txnDate);
              if (isNaN(d.getTime())) return true;
              const monthsBack = cashflowRange === '3m' ? 2 : 5;
              const cutoff = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
              return d >= cutoff && d <= now;
            });

      const txnsToCompute = filteredTxns.length > 0 ? filteredTxns : allTransactions;
      const computed = computeCashflowTimeSeries(txnsToCompute, userProfile.declaredIncome, totalExpenses);
      if (cashflowRange === '3m' && computed.length > 3) return computed.slice(-3);
      if (cashflowRange === '6m' && computed.length > 6) return computed.slice(-6);
      return computed;
    }

    const base = computeCashflowTimeSeries([], userProfile.declaredIncome, totalExpenses);
    if (cashflowRange === '3m' && base.length > 3) return base.slice(-3);
    if (cashflowRange === '6m' && base.length > 6) return base.slice(-6);
    return base;
  }, [allTransactions, userProfile.declaredIncome, totalExpenses, cashflowRange]);

  const formatCompactInr = (val: number) => {
    if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
    return `₹${val}`;
  };

  const activePieSlice = activePieIndex !== null ? pieChartData[activePieIndex] : null;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Editorial Masthead */}
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              FinPilot
            </h1>
            <span className="hidden md:inline-block h-4 w-px bg-[var(--border-hairline)]" />
            <nav className="hidden sm:flex items-center border border-[var(--border-hairline)] rounded-[var(--radius-sm)] bg-[var(--bg-canvas)] p-0.5">
              <button
                onClick={() => setActiveTab('applicant')}
                className={`px-3.5 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold transition ${
                  activeTab === 'applicant'
                    ? 'bg-[var(--bg-ink)] text-[var(--text-on-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Financial Analytics & Credit
              </button>
              <button
                onClick={() => {
                  setActiveTab('officer');
                  fetchOfficerQueue();
                }}
                className={`px-3.5 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold transition ${
                  activeTab === 'officer'
                    ? 'bg-[var(--bg-ink)] text-[var(--text-on-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Officer Portal Queue
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={handleDownloadReport}
              className="px-3 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] transition flex items-center gap-1.5"
              title="Download Official Credit & Underwriting Dossier (PDF)"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Download Audit Report (PDF)
            </button>

            <Link
              href="/kyc"
              className="px-3 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] transition flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Upload Details & KYC
            </Link>

            {isLoggedIn ? (
              <div className="flex items-center gap-2">
                <div className="px-3 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] flex items-center gap-1.5">
                  {userRole === 'OFFICER' ? <Building2 className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                  <span>{userProfile.fullName} ({userRole === 'OFFICER' ? 'Loan Officer' : 'Client'})</span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] text-xs font-semibold text-[var(--text-secondary)] transition flex items-center gap-1"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-xs font-semibold text-white transition flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'applicant' ? (
          <div className="space-y-8">

            {/* Top Asymmetric Ledger Strip */}
            <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] border-t-2 border-t-[var(--border-strong)] rounded-[var(--radius-sm)] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
              {/* Primary Score Focal Column */}
              <div className="lg:col-span-4 p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
                    PyTorch Credit Score
                  </span>
                  <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-mono-num text-[11px] font-semibold">
                    Band {riskBand || 'A'}
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-5xl font-semibold tracking-tight text-[var(--text-primary)] font-mono-num">
                    {evaluating ? '...' : (creditScore || 742)}
                  </span>
                  <span className="text-xs font-mono-num text-[var(--text-muted)]">
                    / 880 · {(Number(pdScore || 0.0425) * 100).toFixed(1)}% PD
                  </span>
                </div>
              </div>

              {/* Secondary Cashflow Ledger Columns */}
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
                <div className="p-6 flex flex-col justify-between gap-3">
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
                    Declared Salary / Income
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
                      ₹{userProfile.declaredIncome ? userProfile.declaredIncome.toLocaleString('en-IN') : '35,000'}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-1 truncate">
                      {userProfile.fullName} · {userProfile.occupation}
                    </div>
                  </div>
                </div>

                <div className="p-6 flex flex-col justify-between gap-3">
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
                    Monthly Expenses
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
                      ₹{totalExpenses.toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs font-mono-num text-[var(--accent-warm)] mt-1 flex items-center gap-1">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      {Math.round((totalExpenses / Math.max(1, userProfile.declaredIncome)) * 100)}% of income
                    </div>
                  </div>
                </div>

                <div className="p-6 flex flex-col justify-between gap-3">
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
                    Net Monthly Surplus
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-mono-num text-[var(--status-positive)]">
                      ₹{netSurplus.toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs font-mono-num text-[var(--status-positive)] mt-1 flex items-center gap-1">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      {Math.round((netSurplus / Math.max(1, userProfile.declaredIncome)) * 100)}% savings rate
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Asymmetric Dark-Ink Score Optimizer Brief */}
            <section className="bg-[var(--bg-ink)] text-[var(--text-on-ink)] rounded-[var(--radius-sm)] border border-[var(--border-on-ink)] grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-4 p-6 border-b lg:border-b-0 lg:border-r border-[var(--border-on-ink)] flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="font-mono-num text-[11px] uppercase tracking-widest text-[var(--text-on-ink-muted)]">
                    Score Optimizer
                  </span>
                  <h2 className="font-display text-2xl font-normal leading-snug">
                    FinPilot AI Savings & Credit Score Booster
                  </h2>
                </div>
                <div className="text-xs font-mono-num text-emerald-400">
                  {discretionaryItems.length > 0
                    ? `+${Math.min(95, Math.max(15, Math.round(discretionaryTotal / 90)))} pts recoverable`
                    : 'Discretionary spend controlled'}
                </div>
              </div>

              <div className="lg:col-span-8 divide-y divide-[var(--border-on-ink)]">
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-rose-300 shrink-0">
                    <Scissors className="w-4 h-4" />
                    <span>Cut Discretionary Spend</span>
                  </div>
                  <div className="text-xs text-[var(--text-on-ink-muted)] sm:text-right">
                    {discretionaryItems.length > 0 ? (
                      <>
                        <span className="font-mono-num font-semibold text-[var(--text-on-ink)]">
                          ₹{discretionaryTotal.toLocaleString('en-IN')}/mo
                        </span>{' '}
                        across {discretionaryItems.map(i => i.name).slice(0, 2).join(', ')}
                      </>
                    ) : (
                      'Minimal discretionary spend'
                    )}
                  </div>
                </div>

                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-300 shrink-0">
                    <Wallet className="w-4 h-4" />
                    <span>Cash Surplus Ratio</span>
                  </div>
                  <div className="text-xs text-[var(--text-on-ink-muted)] sm:text-right">
                    <span className="font-mono-num font-semibold text-[var(--text-on-ink)]">
                      ₹{netSurplus.toLocaleString('en-IN')}/mo
                    </span>{' '}
                    ({Math.round((netSurplus / Math.max(1, userProfile.declaredIncome)) * 100)}% of income · target 25%+)
                  </div>
                </div>

                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-amber-300 shrink-0">
                    <CreditCard className="w-4 h-4" />
                    <span>EMI Debt Ratio</span>
                  </div>
                  <div className="text-xs text-[var(--text-on-ink-muted)] sm:text-right">
                    <span className="font-mono-num font-semibold text-[var(--text-on-ink)]">
                      ₹{emiSpend.toLocaleString('en-IN')}/mo
                    </span>{' '}
                    ({Math.round((emiSpend / Math.max(1, userProfile.declaredIncome)) * 100)}% of salary · keep under 30%)
                  </div>
                </div>
              </div>
            </section>

            {/* Monthly Expenses & AI Necessity Classifier */}
            <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)]">
              <div className="p-6 border-b border-[var(--border-hairline)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-normal text-[var(--text-primary)]">
                  Monthly Expenses & AI Necessity Classifier
                </h2>
                <div className="flex items-center gap-4 text-xs font-mono-num">
                  <span className="text-[var(--text-secondary)]">
                    Total <strong className="text-[var(--text-primary)]">₹{totalExpenses.toLocaleString('en-IN')}</strong>
                  </span>
                  <span className="h-3.5 w-px bg-[var(--border-hairline)]" />
                  <span className="text-[var(--status-positive)]">
                    Surplus <strong>₹{netSurplus.toLocaleString('en-IN')}</strong>
                  </span>
                </div>
              </div>

              {/* Expense Entry Form */}
              <form
                onSubmit={handleAddExpense}
                className="p-5 bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-5 space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Expense Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dining Out, Netflix, Swiggy, Rent, Groceries"
                    value={newExpenseName}
                    onChange={(e) => setNewExpenseName(e.target.value)}
                    className="w-full px-3 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-xs focus:border-[var(--border-strong)] outline-none bg-[var(--bg-surface)] font-medium"
                  />
                </div>

                <div className="md:col-span-3 space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Amount (₹/month)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 2500"
                    value={newExpenseAmount}
                    onChange={(e) => setNewExpenseAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-xs font-mono-num focus:border-[var(--border-strong)] outline-none bg-[var(--bg-surface)] font-medium"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Necessity (1-5)
                  </label>
                  <select
                    value={newExpenseNecessity}
                    onChange={(e) => setNewExpenseNecessity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-xs focus:border-[var(--border-strong)] outline-none bg-[var(--bg-surface)] font-medium"
                  >
                    <option value={5}>5 - Essential</option>
                    <option value={4}>4 - High</option>
                    <option value={3}>3 - Moderate</option>
                    <option value={2}>2 - Low</option>
                    <option value={1}>1 - Discretionary</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="w-full py-2 px-3 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold transition flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add & Score
                  </button>
                </div>
              </form>

              {/* Expenses Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)] font-semibold uppercase tracking-wider text-[11px] border-b border-[var(--border-hairline)]">
                    <tr>
                      <th className="px-5 py-3">Expense Name</th>
                      <th className="px-5 py-3">Monthly Amount</th>
                      <th className="px-5 py-3">User Necessity</th>
                      <th className="px-5 py-3">AI Classification</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {expenseList.map((item, idx) => {
                      const nec = predictNecessity(item.name, item.userNecessity);
                      return (
                        <tr key={`${item.id}-${idx}`} className="hover:bg-[var(--bg-canvas)] transition">
                          <td className="px-5 py-3 font-semibold text-[var(--text-primary)]">{item.name}</td>
                          <td className="px-5 py-3 font-mono-num font-semibold text-[var(--text-primary)]">
                            ₹{item.amount.toLocaleString('en-IN')}
                          </td>
                          <td className="px-5 py-3 font-mono-num text-[var(--text-secondary)]">
                            {item.userNecessity} / 5
                          </td>
                          <td className="px-5 py-3">
                            {nec.isEssential ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--status-positive-soft)] text-[var(--status-positive)] text-[11px] font-semibold">
                                <CheckCircle2 className="w-3 h-3" /> {nec.label}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--status-danger-soft)] text-[var(--status-danger)] text-[11px] font-semibold">
                                <Scissors className="w-3 h-3" /> {nec.label}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right space-x-2">
                            {!nec.isEssential && (
                              <button
                                onClick={() => handleCutExpense(item.id)}
                                className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--status-danger-soft)] hover:bg-red-200 text-[var(--status-danger)] font-semibold text-[11px] transition inline-flex items-center gap-1"
                              >
                                <Scissors className="w-3 h-3" /> Cut Expense
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteExpense(item.id)}
                              className="p-1 text-[var(--text-muted)] hover:text-[var(--status-danger)] transition"
                              aria-label="Delete expense"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Asymmetric 5 / 7 Charts Grid */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Expense Breakdown Donut */}
              <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                  <h3 className="font-display text-lg font-normal text-[var(--text-primary)]">
                    Monthly Expenses Breakdown
                  </h3>
                  <span className="text-xs font-mono-num text-[var(--text-secondary)]">
                    ₹{totalExpenses.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="h-56 relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={62}
                        outerRadius={88}
                        paddingAngle={2}
                        dataKey="value"
                        nameKey="name"
                        isAnimationActive={true}
                        animationDuration={400}
                        onMouseEnter={(_, index) => setActivePieIndex(index)}
                        onMouseLeave={() => setActivePieIndex(null)}
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell
                            key={`pie-slice-${entry.name}-${index}`}
                            fill={entry.color}
                            opacity={activePieIndex === null || activePieIndex === index ? 1 : 0.35}
                            stroke={activePieIndex === index ? '#141815' : 'none'}
                            strokeWidth={activePieIndex === index ? 1.5 : 0}
                            style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#d6d1c7',
                          borderRadius: '2px',
                          boxShadow: 'none',
                          fontSize: '12px'
                        }}
                        formatter={(value: any, name: any) => [
                          `₹${Number(value).toLocaleString('en-IN')}`,
                          name
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute text-center pointer-events-none max-w-[110px]">
                    <div className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-widest truncate">
                      {activePieSlice ? activePieSlice.name : 'Spent'}
                    </div>
                    <div className="text-base font-bold font-mono-num text-[var(--text-primary)]">
                      {activePieSlice
                        ? `₹${(activePieSlice.value / 1000).toFixed(1)}k`
                        : `₹${(totalExpenses / 1000).toFixed(1)}k`}
                    </div>
                    {activePieSlice && (
                      <div className="text-[10px] font-mono-num font-semibold text-[var(--accent-primary)]">
                        {activePieSlice.percent}%
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  {pieChartData.map((cat, catIdx) => (
                    <button
                      type="button"
                      key={`${cat.name}-${catIdx}`}
                      onMouseEnter={() => setActivePieIndex(catIdx)}
                      onMouseLeave={() => setActivePieIndex(null)}
                      onClick={() => setActivePieIndex(activePieIndex === catIdx ? null : catIdx)}
                      className={`flex items-center justify-between px-2.5 py-2 border rounded-[var(--radius-sm)] text-left transition ${
                        activePieIndex === catIdx
                          ? 'bg-[var(--bg-subtle)] border-[var(--border-strong)]'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] hover:border-[var(--border-hairline)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-[var(--text-secondary)] text-[11px] truncate">{cat.name}</span>
                      </div>
                      <span className="font-mono-num font-semibold text-[var(--text-primary)] text-[11px] shrink-0 ml-1">
                        {cat.percent}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cashflow Trajectory */}
              <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-display text-lg font-normal text-[var(--text-primary)]">
                      Cashflow & Inflow Trajectory
                    </h3>
                    <div className="inline-flex border border-[var(--border-hairline)] rounded-[var(--radius-sm)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCashflowChartType('area')}
                        className={`px-2 py-0.5 rounded-[var(--radius-sm)] font-semibold transition ${
                          cashflowChartType === 'area'
                            ? 'bg-[var(--bg-ink)] text-[var(--text-on-ink)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        Trend
                      </button>
                      <button
                        type="button"
                        onClick={() => setCashflowChartType('bar')}
                        className={`px-2 py-0.5 rounded-[var(--radius-sm)] font-semibold transition ${
                          cashflowChartType === 'bar'
                            ? 'bg-[var(--bg-ink)] text-[var(--text-on-ink)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        Bars
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className={`px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary-soft)] hover:bg-emerald-100 text-[var(--accent-primary)] text-xs font-semibold border border-[var(--border-hairline)] transition flex items-center gap-1.5 cursor-pointer ${uploadingDoc ? 'opacity-50 pointer-events-none' : ''}`}>
                      <UploadCloud className="w-3.5 h-3.5" />
                      {uploadingDoc ? 'Extracting...' : 'Upload Statement (PDF/CSV)'}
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
                      className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs font-semibold border border-[var(--border-hairline)] transition flex items-center gap-1.5"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {syncing ? 'Syncing...' : 'Sync AA Data'}
                    </button>
                  </div>
                </div>

                {uploadDocMsg && (
                  <div className={`p-3 border-l-2 text-xs font-semibold flex items-center gap-2 ${
                    uploadDocMsg.includes('Error')
                      ? 'border-[var(--status-danger)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                      : 'border-[var(--status-positive)] bg-[var(--status-positive-soft)] text-[var(--status-positive)]'
                  }`}>
                    {uploadDocMsg.includes('Error') ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{uploadDocMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-sm)] text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[var(--accent-primary)]">
                      {activeStatementName ? `Statement: ${activeStatementName}` : allTransactions.length > 0 ? 'AA Bank Feed' : 'Live Ledger Projection'}
                    </span>
                    <div className="inline-flex border border-[var(--border-hairline)] rounded-[var(--radius-sm)] bg-[var(--bg-surface)] p-0.5 text-[10px] font-mono-num">
                      {(['3m', '6m', 'all'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setCashflowRange(r)}
                          className={`px-1.5 py-0.5 uppercase rounded-[var(--radius-sm)] font-semibold transition ${
                            cashflowRange === r
                              ? 'bg-[var(--bg-ink)] text-[var(--text-on-ink)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[var(--text-secondary)] font-mono-num text-xs flex-wrap">
                    <span>Inflow <strong className="text-[var(--text-primary)]">₹{Math.round(displayCashflowSeries.reduce((s, c) => s + (Number(c.income) || 0), 0) / Math.max(1, displayCashflowSeries.length)).toLocaleString('en-IN')}</strong></span>
                    <span>Outflow <strong className="text-[var(--status-danger)]">₹{Math.round(displayCashflowSeries.reduce((s, c) => s + (Number(c.expense) || 0), 0) / Math.max(1, displayCashflowSeries.length)).toLocaleString('en-IN')}</strong></span>
                    <span>Closing <strong className="text-[var(--status-positive)]">₹{Number(displayCashflowSeries[displayCashflowSeries.length - 1]?.balance || 0).toLocaleString('en-IN')}</strong></span>
                  </div>
                </div>

                {/* Interactive Series Toggles */}
                <div className="flex items-center gap-2 flex-wrap text-[11px]">
                  <button
                    type="button"
                    onClick={() => setVisibleSeries(s => ({ ...s, balance: !s.balance }))}
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] border font-semibold flex items-center gap-1.5 transition ${
                      visibleSeries.balance
                        ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#0f4c3a]" /> Closing Liquidity
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleSeries(s => ({ ...s, income: !s.income }))}
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] border font-semibold flex items-center gap-1.5 transition ${
                      visibleSeries.income
                        ? 'bg-[var(--bg-subtle)] border-[var(--border-strong)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#141815]" /> Inflow / Salary
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleSeries(s => ({ ...s, expense: !s.expense }))}
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] border font-semibold flex items-center gap-1.5 transition ${
                      visibleSeries.expense
                        ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)] text-[var(--status-danger)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#b91c1c]" /> Outflow / Expenses
                  </button>
                </div>

                <div className="h-60 pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    {cashflowChartType === 'area' ? (
                      <AreaChart data={displayCashflowSeries}>
                        <defs>
                          <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0f4c3a" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#0f4c3a" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#141815" stopOpacity={0.12} />
                            <stop offset="95%" stopColor="#141815" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#b91c1c" stopOpacity={0.12} />
                            <stop offset="95%" stopColor="#b91c1c" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e7e3da" vertical={false} />
                        <XAxis dataKey="month" stroke="#78716c" fontSize={11} tickLine={false} />
                        <YAxis stroke="#78716c" fontSize={11} tickLine={false} tickFormatter={formatCompactInr} width={52} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#d6d1c7', borderRadius: '2px', boxShadow: 'none' }}
                          itemStyle={{ color: '#141815', fontSize: '12px' }}
                          formatter={(value: any, name: any) => [`₹${Number(value).toLocaleString('en-IN')}`, name]}
                        />
                        {visibleSeries.balance && (
                          <Area
                            type="monotone"
                            dataKey="balance"
                            stroke="#0f4c3a"
                            strokeWidth={2.5}
                            activeDot={{ r: 5, fill: '#0f4c3a' }}
                            fillOpacity={1}
                            fill="url(#colorBalance)"
                            name="Closing Liquidity (₹)"
                            animationDuration={400}
                          />
                        )}
                        {visibleSeries.income && (
                          <Area
                            type="monotone"
                            dataKey="income"
                            stroke="#141815"
                            strokeWidth={1.75}
                            activeDot={{ r: 4, fill: '#141815' }}
                            fillOpacity={1}
                            fill="url(#colorIncome)"
                            name="Inflow / Salary (₹)"
                            animationDuration={400}
                          />
                        )}
                        {visibleSeries.expense && (
                          <Area
                            type="monotone"
                            dataKey="expense"
                            stroke="#b91c1c"
                            strokeWidth={1.75}
                            strokeDasharray="3 3"
                            activeDot={{ r: 4, fill: '#b91c1c' }}
                            fillOpacity={1}
                            fill="url(#colorExpense)"
                            name="Outflow / Expenses (₹)"
                            animationDuration={400}
                          />
                        )}
                      </AreaChart>
                    ) : (
                      <BarChart data={displayCashflowSeries} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e7e3da" vertical={false} />
                        <XAxis dataKey="month" stroke="#78716c" fontSize={11} tickLine={false} />
                        <YAxis stroke="#78716c" fontSize={11} tickLine={false} tickFormatter={formatCompactInr} width={52} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#d6d1c7', borderRadius: '2px', boxShadow: 'none' }}
                          itemStyle={{ color: '#141815', fontSize: '12px' }}
                          formatter={(value: any, name: any) => [`₹${Number(value).toLocaleString('en-IN')}`, name]}
                        />
                        {visibleSeries.income && (
                          <Bar dataKey="income" fill="#141815" radius={[2, 2, 0, 0]} name="Inflow / Salary (₹)" animationDuration={350} />
                        )}
                        {visibleSeries.expense && (
                          <Bar dataKey="expense" fill="#b91c1c" radius={[2, 2, 0, 0]} name="Outflow / Expenses (₹)" animationDuration={350} />
                        )}
                        {visibleSeries.balance && (
                          <Bar dataKey="balance" fill="#0f4c3a" radius={[2, 2, 0, 0]} name="Closing Liquidity (₹)" animationDuration={350} />
                        )}
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
                {syncStatus && (
                  <div className="p-3 border-l-2 border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold">
                    {syncStatus}
                  </div>
                )}
              </div>
            </section>

            {/* Asymmetric 3 / 4 / 5 Bottom Ledger */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Feature Attributions */}
              <div className="lg:col-span-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                  <h3 className="font-display text-lg font-normal text-[var(--text-primary)]">
                    Score Attributions
                  </h3>
                  <button
                    onClick={handleEvaluateCredit}
                    disabled={evaluating}
                    className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] hover:bg-[var(--border-hairline)] text-[var(--text-primary)] text-[11px] font-semibold transition"
                  >
                    {evaluating ? 'Evaluating...' : 'Re-Evaluate'}
                  </button>
                </div>

                <div className="space-y-3.5">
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
                        <div key={feature} className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-[var(--text-secondary)]">{feature}</span>
                            <span className="font-mono-num font-semibold text-[var(--text-primary)]">{percentVal}%</span>
                          </div>
                          <div className="w-full bg-[var(--bg-subtle)] h-1.5 overflow-hidden">
                            <div
                              className="bg-[var(--accent-primary)] h-full transition-all duration-500"
                              style={{ width: `${Math.min(100, Math.max(5, percentVal))}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Micro-Loan Application */}
              <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] p-6 space-y-5">
                <div className="border-b border-[var(--border-hairline)] pb-3">
                  <h3 className="font-display text-lg font-normal text-[var(--text-primary)]">
                    Apply for Micro-Loan
                  </h3>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Requested Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={requestedAmount}
                      onChange={(e) => setRequestedAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-sm font-mono-num font-semibold text-[var(--text-primary)] focus:border-[var(--border-strong)] outline-none bg-[var(--bg-surface)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Tenure (Months)
                    </label>
                    <select
                      value={tenureMonths}
                      onChange={(e) => setTenureMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-primary)] focus:border-[var(--border-strong)] outline-none bg-[var(--bg-surface)]"
                    >
                      <option value={3}>3 Months</option>
                      <option value={6}>6 Months</option>
                      <option value={12}>12 Months</option>
                      <option value={24}>24 Months</option>
                    </select>
                  </div>

                  <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-sm)] text-xs space-y-1.5">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Est. Monthly EMI</span>
                      <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                        ₹{Math.round((requestedAmount * (1 + 0.12) / tenureMonths)).toLocaleString('en-IN')}/mo
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Interest Rate</span>
                      <span className="font-mono-num font-semibold text-[var(--status-positive)]">12% p.a.</span>
                    </div>
                  </div>

                  <button
                    onClick={handleApplyLoan}
                    className="w-full py-2.5 px-4 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white font-semibold text-xs transition flex items-center justify-center gap-2"
                  >
                    Submit Loan Application <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {loanStatus && (
                    <div className="p-3 border-l-2 border-[var(--status-positive)] bg-[var(--status-positive-soft)] text-[var(--status-positive)] text-xs font-semibold">
                      {loanStatus}
                    </div>
                  )}
                </div>
              </div>

              {/* AI Financial Advisor */}
              <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] p-6 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                    <h3 className="font-display text-lg font-normal text-[var(--text-primary)]">
                      FinPilot AI Advisor
                    </h3>
                    {chatHistory.length > 1 && (
                      <button
                        type="button"
                        onClick={handleClearChat}
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger)] p-1 transition"
                        title="Clear Chat History"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-4 space-y-2.5 max-h-56 overflow-y-auto pr-1 text-xs">
                    {chatHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-[var(--radius-sm)] ${
                          msg.sender === 'user'
                            ? 'bg-[var(--bg-ink)] text-[var(--text-on-ink)] ml-8'
                            : 'bg-[var(--bg-canvas)] text-[var(--text-primary)] mr-8 border border-[var(--border-subtle)]'
                        }`}
                      >
                        {msg.text}
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="p-3 rounded-[var(--radius-sm)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] mr-8 border border-[var(--border-subtle)] space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span>Generating response...</span>
                          <span className="font-mono-num font-semibold text-[var(--accent-primary)]">{chatLoadingProgress}%</span>
                        </div>
                        <div className="w-full bg-[var(--bg-subtle)] h-1 overflow-hidden">
                          <div
                            className="bg-[var(--accent-primary)] h-full transition-all duration-150"
                            style={{ width: `${chatLoadingProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSendMessage} className="flex gap-2 pt-3 border-t border-[var(--border-hairline)]">
                  <input
                    type="text"
                    placeholder="Ask FinPilot AI (e.g. How to cut spend?)..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-xs focus:border-[var(--border-strong)] outline-none bg-[var(--bg-surface)]"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading}
                    className="px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition shrink-0"
                    aria-label="Send message"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </section>
          </div>
        ) : (
          /* Loan Officer Queue */
          <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] border-t-2 border-t-[var(--border-strong)] rounded-[var(--radius-sm)]">
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)]">
              <h2 className="font-display text-2xl font-normal text-[var(--text-primary)]">
                Loan Officer Review Queue
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(true)}
                  className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add New Applicant
                </button>
                <button
                  type="button"
                  onClick={fetchOfficerQueue}
                  className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs font-semibold border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5 font-mono-num"
                >
                  <Layers className="w-3.5 h-3.5" /> Refresh Queue ({officerQueue.length})
                </button>
              </div>
            </div>

            {showAddUserModal && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-[var(--bg-surface)] rounded-[var(--radius-sm)] border border-[var(--border-strong)] p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                    <h3 className="font-display text-lg font-normal text-[var(--text-primary)]">
                      Register New Applicant
                    </h3>
                    <button
                      type="button"
                      onClick={() => { setShowAddUserModal(false); setAddUserMsg(null); }}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm font-semibold"
                    >
                      ✕
                    </button>
                  </div>

                  {addUserMsg && (
                    <div className={`p-3 border-l-2 text-xs font-semibold flex items-center gap-2 ${
                      addUserMsg.includes('Error')
                        ? 'border-[var(--status-danger)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                        : 'border-[var(--status-positive)] bg-[var(--status-positive-soft)] text-[var(--status-positive)]'
                    }`}>
                      {addUserMsg.includes('Error') ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      <span>{addUserMsg}</span>
                    </div>
                  )}

                  <form onSubmit={handleCreateApplicant} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Priya Sharma"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        className="w-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 9812345678"
                        value={newUserPhone}
                        onChange={(e) => setNewUserPhone(e.target.value)}
                        className="w-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] px-3 py-2 text-xs font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                          Monthly Income (₹)
                        </label>
                        <input
                          type="number"
                          value={newUserIncome}
                          onChange={(e) => setNewUserIncome(e.target.value)}
                          className="w-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] px-3 py-2 text-xs font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                          Occupation
                        </label>
                        <input
                          type="text"
                          value={newUserOccupation}
                          onChange={(e) => setNewUserOccupation(e.target.value)}
                          className="w-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                        Temporary Password
                      </label>
                      <input
                        type="text"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        className="w-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] px-3 py-2 text-xs font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        required
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => { setShowAddUserModal(false); setAddUserMsg(null); }}
                        className="flex-1 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[var(--text-primary)] text-xs font-semibold hover:bg-[var(--bg-subtle)] transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={addUserLoading}
                        className="flex-1 py-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold transition flex items-center justify-center gap-1.5"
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
                <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)] font-semibold uppercase tracking-wider text-[11px] border-b border-[var(--border-hairline)]">
                  <tr>
                    <th className="px-5 py-3">App ID</th>
                    <th className="px-5 py-3">Applicant</th>
                    <th className="px-5 py-3">Requested</th>
                    <th className="px-5 py-3">Tenure</th>
                    <th className="px-5 py-3">Credit Score</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Remarks</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {officerQueue.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-[var(--text-muted)]">
                        No loan applications submitted.
                      </td>
                    </tr>
                  ) : (
                    officerQueue.map((app, appIdx) => (
                      <tr key={`${app.id}-${appIdx}`} className="hover:bg-[var(--bg-canvas)] transition">
                        <td className="px-5 py-3 font-mono-num font-semibold text-[var(--accent-primary)]">
                          {app.id.slice(0, 10)}...
                        </td>
                        <td className="px-5 py-3 font-semibold text-[var(--text-primary)]">
                          {app.user?.fullName || 'Applicant'} ({app.user?.phoneNumber || '+91 98765 43210'})
                        </td>
                        <td className="px-5 py-3 font-mono-num font-semibold text-[var(--text-primary)]">
                          ₹{Number(app.requestedAmount).toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3 font-mono-num text-[var(--text-secondary)]">{app.tenureMonths} Mo</td>
                        <td className="px-5 py-3 font-mono-num font-semibold text-[var(--accent-primary)]">
                          {app.creditEvaluation?.creditScore ? `${app.creditEvaluation.creditScore} / 900` : 'Evaluated'}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold ${
                            app.status === 'APPROVED' ? 'bg-[var(--status-positive-soft)] text-[var(--status-positive)]' :
                            app.status === 'REJECTED' ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]' :
                            'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-[var(--text-secondary)] max-w-xs truncate">
                          {app.officerRemarks || 'Under review'}
                        </td>
                        <td className="px-5 py-3 text-right space-x-1.5">
                          <button
                            onClick={handleDownloadReport}
                            title="Download Official Audit Report (PDF)"
                            className="px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold text-[11px] transition inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3 text-[var(--accent-primary)]" /> PDF Dossier
                          </button>
                          {app.status !== 'APPROVED' && (
                            <button
                              onClick={() => handleOfficerDecision(app.id, 'APPROVED', 'Approved by Loan Officer override')}
                              className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--status-positive)] hover:bg-green-800 text-white font-semibold text-[11px] transition inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          )}
                          {app.status !== 'REJECTED' && (
                            <button
                              onClick={() => handleOfficerDecision(app.id, 'REJECTED', 'Rejected based on underwriting policy')}
                              className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--status-danger)] hover:bg-red-800 text-white font-semibold text-[11px] transition inline-flex items-center gap-1"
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
          </section>
        )}
      </main>
    </div>
  );
}
