import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { CashflowBarChart } from '../components/Charts';
import { useLifeOs } from '../context/LifeOsContext';
import type { TransactionItem, TransactionType } from '../types/lifeOs';
import {
  calculateBudgetUsage,
  calculateFinanceSummary,
  exportTransactionsToCsv,
  formatCurrency,
  getLocalDateStr,
  getMonthKey,
} from '../utils/lifeOsLogic';

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Bonus', 'Other'];
const EXPENSE_CATEGORIES = ['Housing', 'Groceries', 'Software', 'Health', 'Dining', 'Transport', 'Utilities', 'Other'];

export function FinanceView() {
  const {
    state,
    copy,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    saveBudget,
    deleteBudget,
  } = useLifeOs();

  const today = getLocalDateStr();
  const currentMonth = getMonthKey(today);

  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [reportScope, setReportScope] = useState<'monthly' | 'yearly'>('monthly');
  const [search, setSearch] = useState('');

  // Transaction modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Groceries');
  const [txDate, setTxDate] = useState(today);
  const [txNotes, setTxNotes] = useState('');
  const [txError, setTxError] = useState('');

  // Budget modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState('Groceries');
  const [budgetLimit, setBudgetLimit] = useState('400');
  const [budgetError, setBudgetError] = useState('');

  const summary = useMemo(
    () => calculateFinanceSummary(state.transactions, currentMonth),
    [state.transactions, currentMonth]
  );

  const budgetRows = useMemo(
    () => calculateBudgetUsage(state.budgets, state.transactions, currentMonth),
    [state.budgets, state.transactions, currentMonth]
  );

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const yearPrefix = currentMonth.slice(0, 4);
    return [...state.transactions]
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (reportScope === 'monthly' && !tx.date.startsWith(currentMonth)) return false;
        if (reportScope === 'yearly' && !tx.date.startsWith(yearPrefix)) return false;
        if (q && !`${tx.title} ${tx.category} ${tx.notes}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, typeFilter, reportScope, search, currentMonth]);

  const openNewTx = () => {
    setEditingTx(null);
    setTxType('expense');
    setTxTitle('');
    setTxAmount('');
    setTxCategory('Groceries');
    setTxDate(today);
    setTxNotes('');
    setTxError('');
    setTxModalOpen(true);
  };

  const openEditTx = (tx: TransactionItem) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTxTitle(tx.title);
    setTxAmount(String(tx.amount));
    setTxCategory(tx.category);
    setTxDate(tx.date);
    setTxNotes(tx.notes);
    setTxError('');
    setTxModalOpen(true);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(txAmount);
    if (!txTitle.trim()) {
      setTxError('Transaction title is required.');
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setTxError('Enter a valid amount greater than 0.');
      return;
    }
    if (editingTx) {
      await updateTransaction({
        ...editingTx,
        type: txType,
        title: txTitle.trim(),
        amount: amountNum,
        category: txCategory,
        date: txDate,
        notes: txNotes.trim(),
      });
    } else {
      await addTransaction({
        type: txType,
        title: txTitle.trim(),
        amount: amountNum,
        category: txCategory,
        date: txDate,
        notes: txNotes.trim(),
      });
    }
    setTxModalOpen(false);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = Number(budgetLimit);
    if (!Number.isFinite(limitNum) || limitNum <= 0) {
      setBudgetError('Budget limit must be greater than 0.');
      return;
    }
    await saveBudget({
      category: budgetCategory,
      monthlyLimit: limitNum,
      monthKey: currentMonth,
    });
    setBudgetModalOpen(false);
  };

  const handleExportCsv = () => {
    const csv = exportTransactionsToCsv(state.transactions, state.profile.currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-os-finance-${currentMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currency = state.profile.currency;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {copy.finance.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {copy.finance.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {copy.finance.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            {copy.finance.printPdf}
          </button>
          <button
            type="button"
            onClick={() => {
              setBudgetError('');
              setBudgetModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
          >
            {copy.finance.addBudget}
          </button>
          <button
            type="button"
            onClick={openNewTx}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {copy.finance.addTransaction}
          </button>
        </div>
      </header>

      {/* Financial Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.finance.totalIncome}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(summary.totalIncome, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.finance.totalExpenses}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.finance.netBalance}
          </p>
          <p
            data-testid="finance-net-balance"
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
              summary.balance >= 0
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatCurrency(summary.balance, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.finance.savingsRate}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.savingsRate}%
          </p>
        </div>
      </section>

      {/* Charts + Category Breakdown + Budgets */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {copy.dashboard.cashflowOverview}
          </h2>
          <CashflowBarChart transactions={state.transactions} currency={currency} />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {copy.finance.expenseBreakdown} ({currentMonth})
          </h2>
          {summary.categoryBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8">
              No expenses logged for {currentMonth}.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {item.category}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {formatCurrency(item.amount, currency)} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${Math.min(100, item.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Monthly Budgets */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {copy.finance.budgetsTitle}
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {currentMonth}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgetRows.map((row) => (
            <div
              key={row.budget.id}
              className="p-4 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {row.budget.category}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {formatCurrency(row.spent, currency)} of{' '}
                    {formatCurrency(row.budget.monthlyLimit, currency)} ({row.percent}%)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-medium ${
                      row.status === 'exceeded'
                        ? 'text-red-600 dark:text-red-400'
                        : row.status === 'warning'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {row.status === 'exceeded'
                      ? 'Over budget'
                      : row.status === 'warning'
                        ? 'Near limit'
                        : 'On track'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void deleteBudget(row.budget.id)}
                    aria-label={`Delete ${row.budget.category} budget`}
                    className="p-1 text-slate-400 hover:text-red-600 no-print"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    row.status === 'exceeded'
                      ? 'bg-red-600'
                      : row.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                  }`}
                  style={{ width: `${Math.min(100, row.percent)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Transaction Ledger */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {copy.finance.ledgerTitle}
          </h2>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ledger..."
              aria-label="Search transactions"
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize ${
                    typeFilter === t
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['monthly', 'yearly'] as const).map((scope) => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => setReportScope(scope)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize ${
                    reportScope === scope
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {scope}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Date</th>
                <th className="py-2.5 pr-4 font-medium">Title</th>
                <th className="py-2.5 pr-4 font-medium">Category</th>
                <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                <th className="py-2.5 text-right font-medium no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {tx.date}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                    {tx.title}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                    {tx.category}
                  </td>
                  <td
                    className={`py-2.5 pr-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap no-print">
                    <button
                      type="button"
                      onClick={() => openEditTx(tx)}
                      aria-label={`Edit transaction '${tx.title}'`}
                      className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteTransaction(tx.id)}
                      aria-label={`Delete transaction '${tx.title}'`}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No transactions match the selected period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transaction Modal */}
      {txModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="tx-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingTx ? 'Edit Transaction' : copy.finance.addTransaction}
              </h2>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                aria-label="Close transaction dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveTx} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setTxType('expense');
                    setTxCategory(EXPENSE_CATEGORIES[0]);
                  }}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    txType === 'expense'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTxType('income');
                    setTxCategory(INCOME_CATEGORIES[0]);
                  }}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    txType === 'income'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Income
                </button>
              </div>

              <div>
                <label htmlFor="tx-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  id="tx-title"
                  type="text"
                  value={txTitle}
                  onChange={(e) => setTxTitle(e.target.value)}
                  placeholder="e.g. Monthly Groceries"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Amount
                  </label>
                  <input
                    id="tx-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="250"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="tx-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    id="tx-date"
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tx-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  id="tx-cat"
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {txError && (
                <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                  {txError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTxModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
                >
                  {copy.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  {copy.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Budget Modal */}
      {budgetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="budget-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {copy.finance.addBudget}
              </h2>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                aria-label="Close budget dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div>
                <label htmlFor="budget-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  id="budget-cat"
                  value={budgetCategory}
                  onChange={(e) => setBudgetCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="budget-limit" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Monthly Limit ({currency})
                </label>
                <input
                  id="budget-limit"
                  type="number"
                  min="1"
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
              {budgetError && (
                <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                  {budgetError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
                >
                  {copy.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  {copy.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
