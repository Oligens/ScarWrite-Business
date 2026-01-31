/**
 * Transaction Validator Unit Tests
 * 
 * Tests for transaction validation rules
 */

import { expect, describe, it, beforeEach } from 'vitest';
import {
  validateTransactionType,
  validateDepositTransaction,
  validateWithdrawalTransaction,
  validateCompleteTransaction,
  getTransactionBalanceRule,
  isTransferTransaction,
  getTransferDirection,
} from '@/utils/transactionValidator';
import type { TransferAccount } from '@/lib/database';

// Mock TransferAccount for testing
const createMockAccount = (overrides?: Partial<TransferAccount>): TransferAccount => {
  return {
    id: 'test-1',
    service_id: 'moncash',
    service_name: 'Moncash',
    balance_digital: 5000,
    balance_cash: 1000,
    currency: 'HTG',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
};

describe('Transaction Validator', () => {
  let mockAccount: TransferAccount;

  beforeEach(() => {
    mockAccount = createMockAccount();
  });

  // ============================================
  // Balance Rule Tests
  // ============================================

  describe('getTransactionBalanceRule', () => {
    it('should return "digital" for sales', () => {
      expect(getTransactionBalanceRule('vente')).toBe('digital');
    });

    it('should return "digital" for expenses', () => {
      expect(getTransactionBalanceRule('dépense')).toBe('digital');
    });

    it('should return "digital" for investments', () => {
      expect(getTransactionBalanceRule('investissement')).toBe('digital');
    });

    it('should return "digital" for contributions', () => {
      expect(getTransactionBalanceRule('apport')).toBe('digital');
    });

    it('should return "both" for deposits', () => {
      expect(getTransactionBalanceRule('dépôt')).toBe('both');
    });

    it('should return "both" for withdrawals', () => {
      expect(getTransactionBalanceRule('retrait')).toBe('both');
    });

    it('should default to "digital" for unknown types', () => {
      expect(getTransactionBalanceRule('unknown' as any)).toBe('digital');
    });
  });

  // ============================================
  // Transfer Detection Tests
  // ============================================

  describe('isTransferTransaction', () => {
    it('should detect deposits as transfer', () => {
      expect(isTransferTransaction('dépôt')).toBe(true);
    });

    it('should detect withdrawals as transfer', () => {
      expect(isTransferTransaction('retrait')).toBe(true);
    });

    it('should not detect sales as transfer', () => {
      expect(isTransferTransaction('vente')).toBe(false);
    });

    it('should not detect expenses as transfer', () => {
      expect(isTransferTransaction('dépense')).toBe(false);
    });
  });

  describe('getTransferDirection', () => {
    it('should return digital->cash for deposits', () => {
      const direction = getTransferDirection('dépôt');
      expect(direction?.source).toBe('digital');
      expect(direction?.destination).toBe('cash');
    });

    it('should return cash->digital for withdrawals', () => {
      const direction = getTransferDirection('retrait');
      expect(direction?.source).toBe('cash');
      expect(direction?.destination).toBe('digital');
    });

    it('should return null for non-transfer transactions', () => {
      expect(getTransferDirection('vente')).toBeNull();
      expect(getTransferDirection('dépense')).toBeNull();
    });
  });

  // ============================================
  // Transaction Type Validation Tests
  // ============================================

  describe('validateTransactionType', () => {
    it('should accept valid sale with sufficient digital balance', () => {
      const result = validateTransactionType('vente', 'moncash', 1000, mockAccount);
      expect(result.valid).toBe(true);
      expect(result.allowedBalance).toBe('digital');
    });

    it('should reject sale with insufficient digital balance', () => {
      const result = validateTransactionType('vente', 'moncash', 6000, mockAccount);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Insufficient');
    });

    it('should accept expense with sufficient balance', () => {
      const result = validateTransactionType('dépense', 'moncash', 2000, mockAccount);
      expect(result.valid).toBe(true);
    });

    it('should reject unknown transaction type', () => {
      const result = validateTransactionType('unknown', 'moncash', 100, mockAccount);
      expect(result.valid).toBe(false);
    });

    it('should allow both balances for deposits', () => {
      const result = validateTransactionType('dépôt', 'moncash', 1000, mockAccount);
      expect(result.valid).toBe(true);
      expect(result.allowedBalance).toBe('both');
    });

    it('should recommend digital for deposits when digital is sufficient', () => {
      const result = validateTransactionType('dépôt', 'moncash', 1000, mockAccount);
      expect(result.recommendedBalance).toBe('digital');
    });

    it('should recommend cash for deposits when only cash is sufficient', () => {
      const account = createMockAccount({ balance_digital: 500, balance_cash: 1000 });
      const result = validateTransactionType('dépôt', 'moncash', 800, account);
      expect(result.recommendedBalance).toBe('cash');
    });
  });

  // ============================================
  // Deposit Validation Tests
  // ============================================

  describe('validateDepositTransaction', () => {
    it('should accept deposit with sufficient digital balance', () => {
      const result = validateDepositTransaction(2000, mockAccount);
      expect(result.valid).toBe(true);
    });

    it('should reject deposit with insufficient digital balance', () => {
      const result = validateDepositTransaction(6000, mockAccount);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Dépôt impossible');
    });

    it('should allow transfers (both balance type)', () => {
      const result = validateDepositTransaction(100, mockAccount);
      expect(result.allowedBalance).toBe('both');
    });
  });

  // ============================================
  // Withdrawal Validation Tests
  // ============================================

  describe('validateWithdrawalTransaction', () => {
    it('should accept withdrawal with sufficient cash balance', () => {
      const result = validateWithdrawalTransaction(500, mockAccount);
      expect(result.valid).toBe(true);
    });

    it('should reject withdrawal with insufficient cash balance', () => {
      const result = validateWithdrawalTransaction(2000, mockAccount);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Retrait impossible');
    });

    it('should recommend cash as source', () => {
      const result = validateWithdrawalTransaction(500, mockAccount);
      expect(result.recommendedBalance).toBe('cash');
    });
  });

  // ============================================
  // Complete Transaction Validation Tests
  // ============================================

  describe('validateCompleteTransaction', () => {
    it('should validate a valid sale transaction', () => {
      const result = validateCompleteTransaction(
        'vente',
        'moncash',
        1000,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(true);
      expect(result.balanceType).toBe('digital');
    });

    it('should reject sale with amount <= 0', () => {
      const result = validateCompleteTransaction(
        'vente',
        'moncash',
        0,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(false);
      expect(result.message).toContain('supérieur à 0');
    });

    it('should reject sale with currency mismatch', () => {
      const result = validateCompleteTransaction(
        'vente',
        'moncash',
        1000,
        mockAccount,
        'USD'  // Account uses HTG
      );
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Devise incorrecte');
    });

    it('should reject amount > 1,000,000 (suspicious)', () => {
      const result = validateCompleteTransaction(
        'vente',
        'moncash',
        1000001,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(false);
      expect(result.message).toContain('suspecte');
    });

    it('should validate a deposit transaction', () => {
      const result = validateCompleteTransaction(
        'dépôt',
        'moncash',
        2000,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(true);
      expect(result.allowedBalance).toBe('both');
    });

    it('should validate a withdrawal transaction', () => {
      const result = validateCompleteTransaction(
        'retrait',
        'moncash',
        500,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(true);
    });

    it('should reject withdrawal with insufficient cash', () => {
      const result = validateCompleteTransaction(
        'retrait',
        'moncash',
        2000,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(false);
      expect(result.message).toContain('impossible');
    });

    it('should validate investment transaction', () => {
      const result = validateCompleteTransaction(
        'investissement',
        'moncash',
        1500,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(true);
      expect(result.balanceType).toBe('digital');
    });
  });

  // ============================================
  // Edge Cases
  // ============================================

  describe('Edge Cases', () => {
    it('should handle very small amounts', () => {
      const result = validateCompleteTransaction(
        'vente',
        'moncash',
        0.01,
        mockAccount,
        'HTG'
      );
      expect(result.valid).toBe(true);
    });

    it('should handle case-insensitive transaction types', () => {
      const result1 = validateTransactionType('VENTE', 'moncash', 100, mockAccount);
      const result2 = validateTransactionType('Vente', 'moncash', 100, mockAccount);
      const result3 = validateTransactionType('vente', 'moncash', 100, mockAccount);
      expect(result1.valid).toBe(result2.valid);
      expect(result2.valid).toBe(result3.valid);
    });

    it('should handle whitespace in transaction types', () => {
      const result = validateTransactionType('  vente  ', 'moncash', 100, mockAccount);
      expect(result.valid).toBe(true);
    });

    it('should work with zero cash balance', () => {
      const account = createMockAccount({ balance_cash: 0 });
      const result = validateDepositTransaction(1000, account);
      expect(result.valid).toBe(true);
    });

    it('should work with zero digital balance', () => {
      const account = createMockAccount({ balance_digital: 0 });
      const result = validateWithdrawalTransaction(500, account);
      expect(result.valid).toBe(false);
    });
  });

  // ============================================
  // Multiple Service Currencies
  // ============================================

  describe('Multiple Currencies', () => {
    it('should validate USD transactions', () => {
      const account = createMockAccount({ currency: 'USD' });
      const result = validateCompleteTransaction(
        'vente',
        'zelle',
        100,
        account,
        'USD'
      );
      expect(result.valid).toBe(true);
    });

    it('should reject currency mismatch for USD', () => {
      const account = createMockAccount({ currency: 'USD' });
      const result = validateCompleteTransaction(
        'vente',
        'zelle',
        100,
        account,
        'HTG'
      );
      expect(result.valid).toBe(false);
    });

    it('should handle EUR transactions', () => {
      const account = createMockAccount({ currency: 'EUR' });
      const result = validateCompleteTransaction(
        'vente',
        'western_union',
        50,
        account,
        'EUR'
      );
      expect(result.valid).toBe(true);
    });
  });
});
