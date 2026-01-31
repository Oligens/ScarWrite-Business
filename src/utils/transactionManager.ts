/**
 * Transaction Manager for Mobile Money (517) Operations
 * 
 * Unified transaction engine for:
 * - Sales/Expenses/Purchases: Affect balance_digital only
 * - Deposits/Withdrawals: Transfer between balance_digital and balance_cash within same service
 * 
 * All operations are logged with service name, currency, and balance type affected
 */

import { updateDigitalBalance, updateCashBalance } from './transferAccountManager';
import type { TransferType } from '@/lib/database';

export interface TransactionContext {
  serviceId: TransferType;
  serviceName: string;
  currency: string;
  amount: number;
  description: string;
  balanceAffected: 'digital' | 'cash' | 'both';
}

export interface TransactionLog {
  timestamp: string;
  type: 'sale' | 'deposit' | 'withdrawal' | 'expense' | 'investment';
  service: string;
  serviceName: string;
  amount: number;
  currency: string;
  balanceAffected: string;
  description: string;
  previousDigital?: number;
  previousCash?: number;
  newDigital?: number;
  newCash?: number;
}

/**
 * Rule 1: Sales, Expenses, Purchases → Affect balance_digital ONLY
 * Transaction represents income/cost at point of transaction
 */
export const processSaleTransaction = async (context: TransactionContext): Promise<TransactionLog> => {
  const { serviceId, serviceName, currency, amount, description } = context;

  try {
    // For sales/expenses, only digital balance is affected
    // (represents the actual transaction in the mobile money system)
    await updateDigitalBalance(serviceId, amount, 'subtract');

    return {
      timestamp: new Date().toISOString(),
      type: 'sale',
      service: serviceId,
      serviceName,
      amount,
      currency,
      balanceAffected: `${serviceName} (Flux Numérique)`,
      description,
    };
  } catch (err) {
    console.error('[TransactionManager] Sale transaction failed:', err);
    throw new Error(`Impossible de traiter la vente: ${(err as any).message}`);
  }
};

/**
 * Rule 2: Deposits → Transfer from balance_digital to balance_cash (same service)
 * Represents moving digital money to physical cash
 */
export const processDepositTransaction = async (context: TransactionContext): Promise<TransactionLog> => {
  const { serviceId, serviceName, currency, amount, description } = context;

  try {
    // First, subtract from digital (money being converted to cash)
    await updateDigitalBalance(serviceId, amount, 'subtract');
    // Then add to cash
    await updateCashBalance(serviceId, amount, 'add');

    return {
      timestamp: new Date().toISOString(),
      type: 'deposit',
      service: serviceId,
      serviceName,
      amount,
      currency,
      balanceAffected: `${serviceName} (Transfert Numérique vers Cash)`,
      description,
    };
  } catch (err) {
    console.error('[TransactionManager] Deposit transaction failed:', err);
    throw new Error(`Impossible de traiter le dépôt: ${(err as any).message}`);
  }
};

/**
 * Rule 3: Withdrawals → Transfer from balance_cash to balance_digital (same service)
 * Represents converting physical cash back to digital
 */
export const processWithdrawalTransaction = async (context: TransactionContext): Promise<TransactionLog> => {
  const { serviceId, serviceName, currency, amount, description } = context;

  try {
    // First, subtract from cash (physical money being converted)
    await updateCashBalance(serviceId, amount, 'subtract');
    // Then add to digital
    await updateDigitalBalance(serviceId, amount, 'add');

    return {
      timestamp: new Date().toISOString(),
      type: 'withdrawal',
      service: serviceId,
      serviceName,
      amount,
      currency,
      balanceAffected: `${serviceName} (Transfert Cash vers Numérique)`,
      description,
    };
  } catch (err) {
    console.error('[TransactionManager] Withdrawal transaction failed:', err);
    throw new Error(`Impossible de traiter le retrait: ${(err as any).message}`);
  }
};

/**
 * Expense Transaction - Same as Sale but tagged as expense
 * Represents cost/fee/expense deducted from digital balance
 */
export const processExpenseTransaction = async (context: TransactionContext): Promise<TransactionLog> => {
  const { serviceId, serviceName, currency, amount, description } = context;

  try {
    // Expenses only affect digital balance (cost incurred)
    await updateDigitalBalance(serviceId, amount, 'subtract');

    return {
      timestamp: new Date().toISOString(),
      type: 'expense',
      service: serviceId,
      serviceName,
      amount,
      currency,
      balanceAffected: `${serviceName} (Flux Numérique)`,
      description,
    };
  } catch (err) {
    console.error('[TransactionManager] Expense transaction failed:', err);
    throw new Error(`Impossible de traiter la dépense: ${(err as any).message}`);
  }
};

/**
 * Investment Transaction - Represent capital expenditure
 * Only affects digital balance (represents investment made)
 */
export const processInvestmentTransaction = async (context: TransactionContext): Promise<TransactionLog> => {
  const { serviceId, serviceName, currency, amount, description } = context;

  try {
    // Investments only affect digital balance
    await updateDigitalBalance(serviceId, amount, 'subtract');

    return {
      timestamp: new Date().toISOString(),
      type: 'investment',
      service: serviceId,
      serviceName,
      amount,
      currency,
      balanceAffected: `${serviceName} (Flux Numérique)`,
      description,
    };
  } catch (err) {
    console.error('[TransactionManager] Investment transaction failed:', err);
    throw new Error(`Impossible de traiter l'investissement: ${(err as any).message}`);
  }
};

/**
 * Generate transaction report line
 * Format for receipts and PDFs
 */
export const generateTransactionReportLine = (log: TransactionLog): string => {
  const typeLabel = {
    sale: 'Vente',
    deposit: 'Dépôt',
    withdrawal: 'Retrait',
    expense: 'Dépense',
    investment: 'Investissement',
  }[log.type];

  return `
Mode de Paiement: ${log.serviceName}
Flux: ${log.balanceAffected}
Type: ${typeLabel}
Montant: ${log.amount.toFixed(2)} ${log.currency}
Description: ${log.description}
Date: ${new Date(log.timestamp).toLocaleString('fr-HT')}
  `.trim();
};

/**
 * Validate transaction currency matches service configuration
 * Used in receipt generation
 */
export const validateTransactionCurrency = (
  receiptCurrency: string,
  serviceCurrency: string,
  serviceName: string
): { valid: boolean; warning?: string } => {
  if (receiptCurrency !== serviceCurrency) {
    return {
      valid: false,
      warning: `Attention: Devise du reçu (${receiptCurrency}) ne correspond pas à la devise du service ${serviceName} (${serviceCurrency})`,
    };
  }
  return { valid: true };
};
