/**
 * Enhanced Report Generators
 * 
 * Generates receipts and reports with:
 * - Dynamic service name and currency from FinanceContext parameters
 * - Clear indication of which balance was affected (digital vs cash)
 * - Validation that receipt currency matches service parameter currency
 * - Consistent formatting across all report types
 */

import type { TransactionLog } from './transactionManager';
import type { TransferType, TransferAccount } from '@/lib/database';

export interface ReceiptLineDetails {
  transactionType: 'sale' | 'expense' | 'deposit' | 'withdrawal' | 'investment';
  serviceName: string;
  serviceCurrency: string;
  currencySymbol: string;
  amount: number;
  balanceAffected: 'digital' | 'cash' | 'both';
  timestamp: string;
  description: string;
}

export interface ReportSummary {
  reportDate: string;
  serviceName: string;
  serviceCurrency: string;
  currencySymbol: string;
  totalTransactions: number;
  totalAmount: number;
  digitalTransactions: number;
  digitalAmount: number;
  cashTransactions: number;
  cashAmount: number;
  lines: ReceiptLineDetails[];
  warnings: string[];
}

/**
 * Generate a formatted receipt line with service details
 * Used in PDF and text reports
 */
export const generateReceiptLine = (details: ReceiptLineDetails): string => {
  const typeLabels: Record<string, string> = {
    sale: 'Vente',
    expense: 'Dépense',
    deposit: 'Dépôt',
    withdrawal: 'Retrait',
    investment: 'Investissement',
  };

  const balanceLabels: Record<string, string> = {
    digital: `${details.serviceName} (Flux Numérique)`,
    cash: `${details.serviceName} (Cash Physique)`,
    both: `${details.serviceName} (Flux Numérique ↔ Cash)`,
  };

  const date = new Date(details.timestamp).toLocaleDateString('fr-HT', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return `
╔════════════════════════════════════════════════════════════╗
║ REÇU DE TRANSACTION - ${details.serviceName.toUpperCase()}
║════════════════════════════════════════════════════════════║
║ Type: ${typeLabels[details.transactionType].padEnd(48)}║
║ Montant: ${details.amount.toFixed(2)} ${details.currencySymbol.padEnd(42)}║
║ Devise: ${details.serviceCurrency.padEnd(50)}║
║ Flux: ${balanceLabels[details.balanceAffected].padEnd(49)}║
║ Description: ${details.description.substring(0, 48).padEnd(48)}║
║ Date: ${date.padEnd(54)}║
║════════════════════════════════════════════════════════════║
║ Important: Ce montant affecte uniquement le flux ${details.balanceAffected}║
╚════════════════════════════════════════════════════════════╝
  `.trim();
};

/**
 * Validate receipt currency matches service configuration
 * Returns validation result with warnings if mismatch found
 */
export const validateReceiptCurrency = (
  receiptCurrency: string,
  serviceDetails: { serviceName: string; currency: string }
): { isValid: boolean; warning?: string } => {
  if (receiptCurrency !== serviceDetails.currency) {
    return {
      isValid: false,
      warning: `⚠️ MISE EN GARDE: La devise du reçu (${receiptCurrency}) ne correspond pas à la devise configurée pour ${serviceDetails.serviceName} (${serviceDetails.currency}). Veuillez vérifier vos paramètres.`,
    };
  }

  return { isValid: true };
};

/**
 * Generate comprehensive report summary
 * Aggregates multiple transactions with balance type tracking
 */
export const generateReportSummary = (
  serviceName: string,
  serviceCurrency: string,
  currencySymbol: string,
  lines: ReceiptLineDetails[]
): ReportSummary => {
  const warnings: string[] = [];
  let totalAmount = 0;
  let digitalAmount = 0;
  let cashAmount = 0;
  let digitalCount = 0;
  let cashCount = 0;

  // Process all lines
  lines.forEach((line) => {
    totalAmount += line.amount;

    if (line.balanceAffected === 'digital' || line.balanceAffected === 'both') {
      digitalAmount += line.amount;
      digitalCount += 1;
    }

    if (line.balanceAffected === 'cash' || line.balanceAffected === 'both') {
      cashAmount += line.amount;
      cashCount += 1;
    }

    // Validate each line's currency
    const validation = validateReceiptCurrency(line.serviceCurrency, {
      serviceName: line.serviceName,
      currency: serviceCurrency,
    });

    if (!validation.isValid && validation.warning) {
      warnings.push(validation.warning);
    }
  });

  return {
    reportDate: new Date().toISOString(),
    serviceName,
    serviceCurrency,
    currencySymbol,
    totalTransactions: lines.length,
    totalAmount,
    digitalTransactions: digitalCount,
    digitalAmount,
    cashTransactions: cashCount,
    cashAmount,
    lines,
    warnings,
  };
};

/**
 * Format report summary for display
 * Human-readable format suitable for console, email, or UI display
 */
export const formatReportSummaryForDisplay = (summary: ReportSummary): string => {
  const lines = [
    '═══════════════════════════════════════════════════════════',
    `RAPPORT CONSOLIDÉ - ${summary.serviceName.toUpperCase()}`,
    '═══════════════════════════════════════════════════════════',
    `Date: ${new Date(summary.reportDate).toLocaleDateString('fr-HT')}`,
    `Devise: ${summary.serviceCurrency} (${summary.currencySymbol})`,
    '',
    '📊 RÉSUMÉ GLOBAL',
    '───────────────────────────────────────────────────────────',
    `Total transactions: ${summary.totalTransactions}`,
    `Montant total: ${summary.totalAmount.toFixed(2)} ${summary.currencySymbol}`,
    '',
    '💳 FLUX NUMÉRIQUE (balance_digital)',
    '───────────────────────────────────────────────────────────',
    `Transactions: ${summary.digitalTransactions}`,
    `Montant: ${summary.digitalAmount.toFixed(2)} ${summary.currencySymbol}`,
    '',
    '💰 CASH PHYSIQUE (balance_cash)',
    '───────────────────────────────────────────────────────────',
    `Transactions: ${summary.cashTransactions}`,
    `Montant: ${summary.cashAmount.toFixed(2)} ${summary.currencySymbol}`,
  ];

  if (summary.warnings.length > 0) {
    lines.push('');
    lines.push('⚠️ AVERTISSEMENTS');
    lines.push('───────────────────────────────────────────────────────────');
    summary.warnings.forEach((warning) => {
      lines.push(`• ${warning}`);
    });
  }

  lines.push('═══════════════════════════════════════════════════════════');

  return lines.join('\n');
};

/**
 * Check if a transfer account has sufficient balance for transaction
 */
export const validateTransactionBalance = (
  account: TransferAccount,
  amount: number,
  balanceType: 'digital' | 'cash' | 'both'
): { sufficient: boolean; message?: string } => {
  if (balanceType === 'digital') {
    if (account.balance_digital < amount) {
      return {
        sufficient: false,
        message: `Solde numérique insuffisant. Disponible: ${account.balance_digital.toFixed(2)} ${account.currency}, Demandé: ${amount.toFixed(2)} ${account.currency}`,
      };
    }
  }

  if (balanceType === 'cash') {
    if (account.balance_cash < amount) {
      return {
        sufficient: false,
        message: `Solde cash insuffisant. Disponible: ${account.balance_cash.toFixed(2)} ${account.currency}, Demandé: ${amount.toFixed(2)} ${account.currency}`,
      };
    }
  }

  if (balanceType === 'both') {
    const total = account.balance_digital + account.balance_cash;
    if (total < amount) {
      return {
        sufficient: false,
        message: `Solde total insuffisant. Disponible: ${total.toFixed(2)} ${account.currency}, Demandé: ${amount.toFixed(2)} ${account.currency}`,
      };
    }
  }

  return { sufficient: true };
};

/**
 * Generate transaction audit trail for compliance
 * Shows all transactions affecting a specific balance type
 */
export const generateAuditTrail = (
  lines: ReceiptLineDetails[],
  balanceType: 'digital' | 'cash'
): ReceiptLineDetails[] => {
  return lines.filter(
    (line) =>
      line.balanceAffected === balanceType || line.balanceAffected === 'both'
  );
};

/**
 * Verify report consistency
 * Ensures all entries have matching currency and proper balance classification
 */
export const verifyReportConsistency = (
  summary: ReportSummary
): { consistent: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Check currency consistency
  summary.lines.forEach((line, index) => {
    if (line.serviceCurrency !== summary.serviceCurrency) {
      errors.push(
        `Ligne ${index + 1}: Devise du service (${line.serviceCurrency}) ne correspond pas à la devise du rapport (${summary.serviceCurrency})`
      );
    }

    if (line.amount <= 0) {
      errors.push(`Ligne ${index + 1}: Montant invalide (${line.amount})`);
    }

    if (!['sale', 'expense', 'deposit', 'withdrawal', 'investment'].includes(line.transactionType)) {
      errors.push(`Ligne ${index + 1}: Type de transaction inconnu (${line.transactionType})`);
    }
  });

  return {
    consistent: errors.length === 0,
    errors,
  };
};
