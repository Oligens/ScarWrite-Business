import { createContext, useContext, useState, useEffect, ReactNode, FC } from 'react';
import { getAccountBalance, loadInitialSettings } from '@/lib/storage';
import type { TransferAccount } from '@/lib/database';
import { getAllTransferAccounts, updateDigitalBalance, updateCashBalance, getTotalMobileMoneyBalance } from '@/utils/transferAccountManager';
import { validateCompleteTransaction } from '@/utils/transactionValidator';
import { validateReceiptCurrency } from '@/utils/reportGenerators';

type VerificationResult = { valide: boolean; mode?: 'CRITIQUE' | 'SIMPLE' };

interface TransactionValidationInfo {
  valid: boolean;
  balanceType?: 'digital' | 'cash';
  message?: string;
  allowedBalance?: 'digital' | 'cash' | 'both';
}

interface FinanceState {
  soldes: { '5311': number; '512': number; '517': number };
  soldesInitiaux: { '5311': number; '512': number; '517': number };
  transferAccounts: TransferAccount[];
  isLoading: boolean;
  soustraireMontant: (accountCode: '5311' | '512' | '517', montant: number) => void;
  ajouterMontant: (accountCode: '5311' | '512' | '517', montant: number) => void;
  rafraichirSoldes: () => Promise<void>;
  verifierSolde: (type: 'retrait' | 'transfert' | 'depot', montant: number, source: '5311' | '512' | '517', serviceId?: string) => VerificationResult;
  validateTransaction517: (accountingType: string, serviceId: string, amount: number, currency: string) => TransactionValidationInfo;
  showErrorOverlay: boolean;
  setShowErrorOverlay: (show: boolean) => void;
  errorOverlayData: { montant: number; soldeActuel: number; manquant: number } | null;
  updateTransferAccounts: () => Promise<void>;
}

const FinanceContext = createContext<FinanceState | undefined>(undefined);

export const FinanceProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [soldes, setSoldes] = useState<{ '5311': number; '512': number; '517': number }>({
    '5311': 0,
    '512': 0,
    '517': 0,
  });
  const [soldesInitiaux, setSoldesInitiaux] = useState<{ '5311': number; '512': number; '517': number }>({
    '5311': 0,
    '512': 0,
    '517': 0,
  });
  const [transferAccounts, setTransferAccounts] = useState<TransferAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showErrorOverlay, setShowErrorOverlay] = useState(false);
  const [errorOverlayData, setErrorOverlayData] = useState<{ montant: number; soldeActuel: number; manquant: number } | null>(null);

  const updateTransferAccounts = async () => {
    try {
      const accounts = await getAllTransferAccounts();
      setTransferAccounts(accounts);
    } catch (err) {
      console.error('[FinanceContext] Error updating transfer accounts:', err);
    }
  };

  // Fonction de validation des transactions 517
  const validateTransaction517 = (
    accountingType: string,
    serviceId: string,
    amount: number,
    currency: string
  ): TransactionValidationInfo => {
    try {
      const account = transferAccounts.find(a => a.service_id === serviceId);
      
      if (!account) {
        return {
          valid: false,
          message: `Service Mobile Money '${serviceId}' non trouvé`,
        };
      }

      // Utiliser la validation complète des transactions
      const validation = validateCompleteTransaction(
        accountingType,
        serviceId as any,
        amount,
        account,
        currency
      );

      // Vérifier la devise du reçu
      const currencyValidation = validateReceiptCurrency(currency, {
        serviceName: account.service_name,
        currency: account.currency,
      });

      if (!currencyValidation.isValid) {
        console.warn('[FinanceContext]', currencyValidation.warning);
      }

      return {
        valid: validation.valid,
        balanceType: validation.balanceType,
        message: validation.message,
        allowedBalance: validation.allowedBalance,
      };
    } catch (err) {
      console.error('[FinanceContext] Error validating transaction:', err);
      return {
        valid: false,
        message: `Erreur lors de la validation: ${(err as any).message}`,
      };
    }
  };

  // Charge les soldes au montage
  useEffect(() => {
    rafraichirSoldes();
    updateTransferAccounts();
  }, []);

  // ✅ FONCTION DE VÉRIFICATION DE SOLDE (Logique de Conformité Financière)
  const verifierSolde = (type: 'retrait' | 'transfert' | 'depot', montant: number, source: '5311' | '512' | '517', serviceId?: string): VerificationResult => {
    if (source === '517' && serviceId) {
      // Pour les comptes 517, vérifier uniquement la balance_digital
      const account = transferAccounts.find(a => a.service_id === serviceId);
      if (!account) {
        return { valide: false, mode: 'SIMPLE' };
      }
      
      if (montant > account.balance_digital) {
        const manquant = montant - account.balance_digital;
        console.warn('[FinanceContext] Solde numerique insuffisant:', {
          service: account.service_name,
          soldeActuel: account.balance_digital,
          montant,
          manquant
        });
        return { valide: false, mode: 'SIMPLE' };
      }
      return { valide: true };
    }

    // Pour 5311 et 512, vérifier les soldes normaux
    const soldeActuel = soldes[source] || 0;
    
    if (montant > soldeActuel) {
      const manquant = montant - soldeActuel;
      
      if (type === 'retrait' && source === '5311') {
        // ❌ RETRAIT CAISSE INSUFFISANT -> Alerte CRITIQUE (plein écran rouge)
        console.warn('[FinanceContext] ERREUR CRITIQUE: Retrait caisse impossible', {
          soldeActuel,
          montant,
          manquant
        });
        setErrorOverlayData({ montant, soldeActuel, manquant });
        setShowErrorOverlay(true);
        return { valide: false, mode: 'CRITIQUE' };
      }
      
      // ⚠️ DÉPÔT/TRANSFERT INSUFFISANT -> Alerte SIMPLE
      console.warn('[FinanceContext] Avertissement: Solde insuffisant', {
        type,
        source,
        soldeActuel,
        montant,
        manquant
      });
      return { valide: false, mode: 'SIMPLE' };
    }
    
    return { valide: true };
  };

  const rafraichirSoldes = async () => {
    setIsLoading(true);
    try {
      // Charger les soldes initiaux (paramètres)
      const initialSettings = loadInitialSettings();
      setSoldesInitiaux({
        '5311': initialSettings.initialCash,
        '512': initialSettings.initialBank,
        '517': initialSettings.initialCash > 0 || initialSettings.initialBank > 0 ? 0 : 0, // Mobile Money initial = 0 (sauf si configuré)
      });

      // Charger les soldes courants (initial + transactions)
      const bal5311 = await getAccountBalance('5311');
      const bal512 = await getAccountBalance('512');
      
      // Pour 517 (Mobile Money), récupérer le total des comptes de transfert
      let bal517 = 0;
      try {
        const mobileTotals = await getTotalMobileMoneyBalance();
        bal517 = mobileTotals.total || 0;
      } catch (err) {
        console.warn('[FinanceContext] Erreur récupération solde Mobile Money:', err);
        bal517 = 0;
      }
      
      setSoldes({
        '5311': bal5311,
        '512': bal512,
        '517': bal517,
      });
      
      console.log('[FinanceContext] Soldes rafraîchis:', { bal5311, bal512, bal517 });
      console.log('[FinanceContext] Soldes initiaux:', { initial5311: initialSettings.initialCash, initial512: initialSettings.initialBank, initial517: 0 });
    } catch (err) {
      console.error('[FinanceContext] Erreur rafraîchissement soldes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const soustraireMontant = (accountCode: '5311' | '512' | '517', montant: number) => {
    setSoldes(prev => ({
      ...prev,
      [accountCode]: Math.round((prev[accountCode] - montant) * 100) / 100,
    }));
    console.log(`[FinanceContext] Soustraction ${montant} du compte ${accountCode}`);
  };

  const ajouterMontant = (accountCode: '5311' | '512' | '517', montant: number) => {
    setSoldes(prev => ({
      ...prev,
      [accountCode]: Math.round((prev[accountCode] + montant) * 100) / 100,
    }));
    console.log(`[FinanceContext] Ajout ${montant} au compte ${accountCode}`);
  };

  // Émettre un événement custom quand les soldes changent
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('soldes-updated', { detail: soldes }));
    }
  }, [soldes]);

  return (
    <FinanceContext.Provider 
      value={{ 
        soldes, 
        soldesInitiaux,
        transferAccounts,
        isLoading,
        soustraireMontant, 
        ajouterMontant,
        rafraichirSoldes,
        verifierSolde,
        validateTransaction517,
        showErrorOverlay,
        setShowErrorOverlay,
        errorOverlayData,
        updateTransferAccounts,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance doit être utilisé dans un FinanceProvider');
  }
  return context;
};
