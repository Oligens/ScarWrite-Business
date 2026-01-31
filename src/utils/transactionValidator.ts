/**
 * Transaction Validation Service
 * 
 * Enforces business rules for Mobile Money 517 operations:
 * 1. Sales/Expenses/Purchases → Affect balance_digital ONLY
 * 2. Investments → Affect balance_digital ONLY
 * 3. Deposits → Transfer digital → cash
 * 4. Withdrawals → Transfer cash → digital
 * 5. All currency must match service configuration
 */

import type { TransferType, TransferAccount } from '@/lib/database';
import { validateTransactionBalance } from './reportGenerators';

export type TransactionTypeAllowedFor = 'digital' | 'cash' | 'both';

export interface TransactionValidationResult {
  valid: boolean;
  message?: string;
  allowedBalance?: TransactionTypeAllowedFor;
  recommendedBalance?: TransactionTypeAllowedFor;
}

/**
 * Map accounting transaction types to 517 balance rules
 */
export const getTransactionBalanceRule = (
  accountingType: 'vente' | 'dépense' | 'investissement' | 'apport' | 'dépôt' | 'retrait'
): TransactionTypeAllowedFor => {
  switch (accountingType) {
    // Sales and expenses ONLY affect digital balance
    case 'vente':
    case 'dépense':
    case 'investissement':
      return 'digital';

    // Deposits and withdrawals can affect both (transfer between them)
    case 'dépôt':
    case 'retrait':
      return 'both';

    // Contributions/Apports use digital (income)
    case 'apport':
      return 'digital';

    default:
      return 'digital'; // Default safe behavior
  }
};

/**
 * Validate that a transaction respects the business rules
 */
export const validateTransactionType = (
  accountingType: string,
  serviceId: TransferType,
  amount: number,
  account: TransferAccount
): TransactionValidationResult => {
  // Normalize transaction type
  const normalizedType = accountingType
    .toLowerCase()
    .trim() as any;

  // Check if valid transaction type
  const validTypes = ['vente', 'dépense', 'investissement', 'apport', 'dépôt', 'retrait'];
  if (!validTypes.includes(normalizedType)) {
    return {
      valid: false,
      message: `Type de transaction invalide: ${accountingType}. Doit être l'un de: ${validTypes.join(', ')}`,
    };
  }

  const allowedBalance = getTransactionBalanceRule(normalizedType);

  // For digital-only operations, check digital balance
  if (allowedBalance === 'digital') {
    const validation = validateTransactionBalance(account, amount, 'digital');
    if (!validation.sufficient) {
      return {
        valid: false,
        message: validation.message,
        allowedBalance,
      };
    }

    return {
      valid: true,
      allowedBalance,
      recommendedBalance: 'digital',
    };
  }

  // For operations that allow both (deposits/withdrawals)
  if (allowedBalance === 'both') {
    const validation = validateTransactionBalance(account, amount, 'both');
    if (!validation.sufficient) {
      return {
        valid: false,
        message: validation.message,
        allowedBalance,
      };
    }

    // Try to use digital balance first
    if (account.balance_digital >= amount) {
      return {
        valid: true,
        allowedBalance,
        recommendedBalance: 'digital',
      };
    }

    // Otherwise use cash
    return {
      valid: true,
      allowedBalance,
      recommendedBalance: 'cash',
    };
  }

  return {
    valid: false,
    message: 'Règle de transaction non supportée',
    allowedBalance: 'digital',
  };
};

/**
 * Validate deposit transaction rules
 */
export const validateDepositTransaction = (
  amount: number,
  account: TransferAccount
): TransactionValidationResult => {
  // Deposits convert digital money to cash
  const validation = validateTransactionBalance(account, amount, 'digital');

  if (!validation.sufficient) {
    return {
      valid: false,
      message: `Dépôt impossible: ${validation.message}`,
      allowedBalance: 'both',
    };
  }

  return {
    valid: true,
    allowedBalance: 'both',
    recommendedBalance: 'digital', // Source of the transfer
  };
};

/**
 * Validate withdrawal transaction rules
 */
export const validateWithdrawalTransaction = (
  amount: number,
  account: TransferAccount
): TransactionValidationResult => {
  // Withdrawals convert cash money back to digital
  const validation = validateTransactionBalance(account, amount, 'cash');

  if (!validation.sufficient) {
    return {
      valid: false,
      message: `Retrait impossible: ${validation.message}`,
      allowedBalance: 'both',
    };
  }

  return {
    valid: true,
    allowedBalance: 'both',
    recommendedBalance: 'cash', // Source of the transfer
  };
};

/**
 * Get detailed explanation of transaction rules for this type
 */
export const getTransactionRuleExplanation = (
  accountingType: string
): string => {
  const type = accountingType.toLowerCase().trim();

  switch (type) {
    case 'vente':
      return 'Une vente affecte uniquement le solde numérique (balance_digital) du service Mobile Money. Le montant est immédiatement déduit de votre flux de transactions numériques.';

    case 'dépense':
      return 'Une dépense affecte uniquement le solde numérique (balance_digital). Cela représente un coût ou une charge appliquée au flux numérique du service.';

    case 'investissement':
      return 'Un investissement affecte uniquement le solde numérique (balance_digital). Cela représente un capital dépensé à partir du flux numérique.';

    case 'apport':
      return 'Une contribution (Apport) ajoute au solde numérique (balance_digital). Cela augmente votre flux numérique disponible.';

    case 'dépôt':
      return 'Un dépôt convertit votre flux numérique (balance_digital) en cash physique (balance_cash). Le montant est soustrait du numérique et ajouté au cash.';

    case 'retrait':
      return 'Un retrait convertit votre cash physique (balance_cash) en flux numérique (balance_digital). Le montant est soustrait du cash et ajouté au numérique.';

    default:
      return 'Type de transaction inconnu.';
  }
};

/**
 * Check if a transaction type allows transfer between balance types
 */
export const isTransferTransaction = (
  accountingType: string
): boolean => {
  const type = accountingType.toLowerCase().trim();
  return ['dépôt', 'retrait'].includes(type);
};

/**
 * Get the source and destination balance types for a transfer
 */
export const getTransferDirection = (
  accountingType: string
): { source: 'digital' | 'cash'; destination: 'digital' | 'cash' } | null => {
  const type = accountingType.toLowerCase().trim();

  if (type === 'dépôt') {
    return { source: 'digital', destination: 'cash' };
  }

  if (type === 'retrait') {
    return { source: 'cash', destination: 'digital' };
  }

  return null;
};

/**
 * Comprehensive validation combining all rules
 */
export const validateCompleteTransaction = (
  accountingType: string,
  serviceId: TransferType,
  amount: number,
  account: TransferAccount,
  currency: string
): TransactionValidationResult & { balanceType?: 'digital' | 'cash' } => {
  // Validate amount
  if (amount <= 0) {
    return {
      valid: false,
      message: 'Le montant doit être supérieur à 0',
      allowedBalance: 'digital',
    };
  }

  // Validate currency match
  if (currency !== account.currency) {
    return {
      valid: false,
      message: `Devise incorrecte. Service ${serviceId} utilise ${account.currency}, vous avez spécifié ${currency}`,
      allowedBalance: 'digital',
    };
  }

  // Validate amount doesn't exceed reasonable transaction limits
  if (amount > 1000000) {
    return {
      valid: false,
      message: 'Montant suspecte (>1,000,000). Veuillez vérifier votre saisie.',
      allowedBalance: 'digital',
    };
  }

  // Validate transaction type rules
  const typeValidation = validateTransactionType(accountingType, serviceId, amount, account);

  if (!typeValidation.valid) {
    return typeValidation;
  }

  // Additional validations for transfer types
  if (isTransferTransaction(accountingType)) {
    const type = accountingType.toLowerCase().trim();

    if (type === 'dépôt') {
      const depositValidation = validateDepositTransaction(amount, account);
      return {
        ...depositValidation,
        balanceType: 'digital',
      };
    }

    if (type === 'retrait') {
      const withdrawalValidation = validateWithdrawalTransaction(amount, account);
      return {
        ...withdrawalValidation,
        balanceType: 'cash',
      };
    }
  }

  return {
    ...typeValidation,
    balanceType: typeValidation.recommendedBalance,
  };
};
