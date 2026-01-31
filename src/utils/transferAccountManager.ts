import { db, addTransferWithTransaction } from '@/lib/database';
import type { TransferAccount, TransferType } from '@/lib/database';

const DEFAULT_SERVICES: TransferType[] = ['zelle', 'moncash', 'natcash', 'cam_transfert', 'western_union', 'moneygram', 'autre'];

export const initializeDefaultTransferAccounts = async (): Promise<void> => {
  try {
    if (!db.isOpen()) await db.open();
    const count = await db.transfer_accounts.count();
    if (count === 0) {
      const now = new Date().toISOString();
      const defaults: TransferAccount[] = DEFAULT_SERVICES.map((service_id) => ({
        id: `transfer_${service_id}`,
        service_id,
        service_name: service_id.charAt(0).toUpperCase() + service_id.slice(1).replace('_', ' '),
        balance_digital: 0,
        balance_cash: 0,
        currency: 'HTG',
        created_at: now,
        updated_at: now,
      }));
      await db.transfer_accounts.bulkAdd(defaults);
      console.log('[TransferAccountManager] Default transfer accounts initialized.');
    }
  } catch (err) {
    console.warn('[TransferAccountManager] Initialization failed:', err);
  }
};

export const getAllTransferAccounts = async (): Promise<TransferAccount[]> => {
  try {
    if (!db.isOpen()) await db.open();
    const accounts = await db.transfer_accounts.toArray();
    return accounts.sort((a, b) => a.service_id.localeCompare(b.service_id));
  } catch (err) {
    console.error('[TransferAccountManager] Error fetching accounts:', err);
    return [];
  }
};

export const getTransferAccountById = async (id: string): Promise<TransferAccount | undefined> => {
  try {
    if (!db.isOpen()) await db.open();
    return await db.transfer_accounts.get(id);
  } catch (err) {
    console.error('[TransferAccountManager] Error fetching account:', err);
    return undefined;
  }
};

export const updateTransferAccount = async (id: string, updates: Partial<Omit<TransferAccount, 'id' | 'created_at'>>): Promise<void> => {
  try {
    if (!db.isOpen()) await db.open();
    await db.transfer_accounts.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
    });
    console.log(`[TransferAccountManager] Updated account ${id}`);
  } catch (err) {
    console.error('[TransferAccountManager] Error updating account:', err);
    throw err;
  }
};

export const updateDigitalBalance = async (serviceId: TransferType, amount: number, operation: 'add' | 'subtract'): Promise<void> => {
  try {
    if (!db.isOpen()) await db.open();
    const account = await db.transfer_accounts.where('service_id').equals(serviceId).first();
    if (!account) throw new Error(`Account not found for service ${serviceId}`);
    
    const newBalance = operation === 'add' ? account.balance_digital + amount : account.balance_digital - amount;
    if (newBalance < 0) {
      throw new Error(`Insufficient digital balance for ${serviceId}. Available: ${account.balance_digital}`);
    }
    
    await updateTransferAccount(account.id, { balance_digital: Math.round(newBalance * 100) / 100 });
  } catch (err) {
    console.error('[TransferAccountManager] Error updating balance:', err);
    throw err;
  }
};

export const updateCashBalance = async (serviceId: TransferType, amount: number, operation: 'add' | 'subtract'): Promise<void> => {
  try {
    if (!db.isOpen()) await db.open();
    const account = await db.transfer_accounts.where('service_id').equals(serviceId).first();
    if (!account) throw new Error(`Account not found for service ${serviceId}`);
    
    const newBalance = operation === 'add' ? account.balance_cash + amount : account.balance_cash - amount;
    if (newBalance < 0) {
      throw new Error(`Insufficient cash balance for ${serviceId}. Available: ${account.balance_cash}`);
    }
    
    await updateTransferAccount(account.id, { balance_cash: Math.round(newBalance * 100) / 100 });
  } catch (err) {
    console.error('[TransferAccountManager] Error updating cash balance:', err);
    throw err;
  }
};

export const getTotalMobileMoneyBalance = async (): Promise<{ digital: number; cash: number; total: number }> => {
  try {
    if (!db.isOpen()) await db.open();
    const accounts = await db.transfer_accounts.toArray();
    const digital = accounts.reduce((sum, a) => sum + (a.balance_digital || 0), 0);
    const cash = accounts.reduce((sum, a) => sum + (a.balance_cash || 0), 0);
    return {
      digital: Math.round(digital * 100) / 100,
      cash: Math.round(cash * 100) / 100,
      total: Math.round((digital + cash) * 100) / 100,
    };
  } catch (err) {
    console.error('[TransferAccountManager] Error calculating total:', err);
    return { digital: 0, cash: 0, total: 0 };
  }
};

// Utilité: mise à jour synchronisée des soldes pour le "Guichet Express"
export const updateServiceBalances = async (
  serviceId: string,
  operationType: 'deposit' | 'transfer' | 'withdrawal',
  amount: number,
  fees: number,
  commission: number
): Promise<{ newCash: number; newDigital: number } | null> => {
  try {
    if (!db.isOpen()) await db.open();
    // Rechercher par id en priorité, sinon par service_id
    let account = await db.transfer_accounts.get(serviceId);
    if (!account) {
      account = await db.transfer_accounts.where('service_id').equals(serviceId as any).first();
    }
    if (!account) {
      console.warn('[TransferAccountManager] updateServiceBalances: account not found', serviceId);
      return null;
    }

    // Prefer using the transactional helper so both a transfer report and an operation
    // are created atomically and accounting balances are updated accordingly.
    const transferType = (account.service_id || account.service_name || '').toLowerCase();

    try {
      const payload: any = {
        transfer_type: transferType,
        custom_type_name: account.service_name,
        transfer_date: new Date().toISOString(),
        amount_gourdes: amount,
        transfer_fee: fees,
        commission: commission,
        operation_type: operationType,
        sender_name: undefined,
        sender_phone: undefined,
        receiver_name: undefined,
        receiver_phone: undefined,
      };

      const { transferId, operation } = await addTransferWithTransaction(payload, payload as any);

      // If operation was created, use its cash_after/digital_after to update the transfer_accounts mirror
      if (operation) {
        const newCash = Math.round((operation.cash_after || 0) * 100) / 100;
        const newDigital = Math.round((operation.digital_after || 0) * 100) / 100;
        await updateTransferAccount(account.id, { balance_cash: newCash, balance_digital: newDigital });

        // Emit events for UI sync
        try { if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('transfer-accounts-updated', { detail: { id: account.id, newCash, newDigital } }));
          window.dispatchEvent(new CustomEvent('ledger-updated', { detail: { operationId: operation.id, transferId } }));
        } } catch (e) { /* ignore */ }

        return { newCash, newDigital };
      }
    } catch (err) {
      // Fallback: if transactional save fails, still attempt local mirror update using naive math
      console.warn('[TransferAccountManager] transactional update failed, falling back to local mirror:', err);
    }

    // Fallback mirror logic (keeps previous behavior)
    let newCash = account.balance_cash || 0;
    let newDigital = account.balance_digital || 0;

    if (operationType === 'deposit' || operationType === 'transfer') {
      newCash = Math.round((newCash + amount + fees) * 100) / 100;
      newDigital = Math.round((newDigital - amount - commission) * 100) / 100;
    } else if (operationType === 'withdrawal') {
      newCash = Math.round((newCash - amount) * 100) / 100;
      newDigital = Math.round((newDigital + amount + fees + commission) * 100) / 100;
    }

    await updateTransferAccount(account.id, { balance_cash: newCash, balance_digital: newDigital });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('transfer-accounts-updated', { detail: { id: account.id, newCash, newDigital } }));
    }

    return { newCash, newDigital };
  } catch (err) {
    console.error('[TransferAccountManager] updateServiceBalances error:', err);
    throw err;
  }
};

// Initialize on module load
initializeDefaultTransferAccounts().catch(() => {});
