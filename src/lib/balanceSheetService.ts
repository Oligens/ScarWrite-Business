import { db } from './database';
import type { TransferType, Product } from './database';
import { getSettings, getDynamicProfitAndLoss, decryptObject } from './storage';

// Account mapping for transfer services and balance sheet categories
export const ACCOUNT_MAP = {
  CASH: '5311',           // Caisse Centrale
  ZELLE: '1020',          // Actif Circulant - Zelle
  MONCASH: '1030',        // Actif Circulant - MonCash
  NATCASH: '1031',        // Actif Circulant - NatCash
  CAM_TRANSFERT: '1032',  // Actif Circulant - Cam Transfert
  WESTERN_UNION: '1033',  // Actif Circulant - Western Union
  MONEYGRAM: '1034',      // Actif Circulant - MoneyGram
  AUTRE: '1035',          // Actif Circulant - Autre (custom services)
  EQUIPMENT: '2100',      // Actif Immobilisé - Équipements
  FURNITURE: '2110',      // Actif Immobilisé - Mobilier
  SUPPLIERS: '401',       // Passif CT - Dettes Fournisseurs
  INCOME_TAX: '444',      // Passif CT - Provisions pour impôts
  CAPITAL: '101',         // Capitaux Propres - Capital social
} as const;

// Service name to account code mapping
export const SERVICE_TO_ACCOUNT: Record<TransferType | 'cash' | string, string> = {
  zelle: ACCOUNT_MAP.ZELLE,
  moncash: ACCOUNT_MAP.MONCASH,
  natcash: ACCOUNT_MAP.NATCASH,
  cam_transfert: ACCOUNT_MAP.CAM_TRANSFERT,
  western_union: ACCOUNT_MAP.WESTERN_UNION,
  moneygram: ACCOUNT_MAP.MONEYGRAM,
  autre: ACCOUNT_MAP.AUTRE,
  cash: ACCOUNT_MAP.CASH,
} as const;

// Detailed balance sheet with categorized structure
export interface DetailedBalanceSheet {
  actifs: {
    actifsCoulants: {
      zelle: number;
      moncash: number;
      natcash: number;
      cam_transfert: number;
      western_union: number;
      moneygram: number;
      autre: number;
      cash: number;
      totalActifsCirculants: number;
    };
    actifsImmobilises: {
      equipements: number;
      mobilier: number;
      totalActifsImmobilises: number;
    };
    totalActifs: number;
  };
  passifs: {
    passifCourtTerme: {
      dettesFournisseurs: number;
      provisionsImpots: number;
      totalPassifCT: number;
    };
  };
  capitaux: {
    capitalSocial: number;
    resultatNet: number;
    totalCapitaux: number;
  };
  totalPassifsEtCapitaux: number;
  discrepancy: number;
  balanced: boolean;
}

interface StoredAccountingEntry {
  id: string;
  journal_date: string;
  transaction_type?: string;
  transaction_id?: string;
  account_code?: string;
  account_name?: string;
  debit?: number;
  credit?: number;
  description?: string;
  created_at?: string;
  encrypted_payload?: string;
}

export const getDetailedBalanceSheet = async (asOfDate: string): Promise<DetailedBalanceSheet> => {
  try {
    // Retrieve balances from the balances table (real-time transfer service balances)
    const balances = await db.balances.toArray();
    const balanceMap = new Map<string, number>();
    balances.forEach((b: any) => {
      balanceMap.set(b.id, b.amount ?? 0);
    });

    // Actifs Circulants - Transfer service balances
    const zelleBalance = balanceMap.get('balance_zelle') ?? 0;
    const moncashBalance = balanceMap.get('balance_moncash') ?? 0;
    const natcashBalance = balanceMap.get('balance_natcash') ?? 0;
    const cam_transfertBalance = balanceMap.get('balance_autre') ?? 0; // cam_transfert maps to 'autre' in seeding
    const western_unionBalance = balanceMap.get('balance_western_union') ?? 0;
    const moneygamBalance = balanceMap.get('balance_moneygram') ?? 0;
    const autreBalance = 0; // custom services (not auto-tracked)
    const cashBalance = balanceMap.get('balance_cash') ?? 0;

    const totalActifsCirculants = zelleBalance + moncashBalance + natcashBalance + cam_transfertBalance + western_unionBalance + moneygamBalance + autreBalance + cashBalance;

    // Actifs Immobilisés (from products marked as assets)
    const assetsList: Product[] = await db.products.filter((p: any) => p.is_asset === true).toArray();
    let equipementsTotal = 0;
    let mobilierTotal = 0;
    assetsList.forEach(a => {
      const net = (a.purchase_price ?? 0) - (a.accumulated_amortization ?? 0);
      if (a.entity_type === 'equipment' || a.name?.toLowerCase().includes('équipement')) {
        equipementsTotal += net;
      } else {
        mobilierTotal += net;
      }
    });
    const totalActifsImmobilises = equipementsTotal + mobilierTotal;
    const totalActifs = totalActifsCirculants + totalActifsImmobilises;

    // Passif Court Terme - from accounting entries
    const entries: StoredAccountingEntry[] = await db.accounting_entries.where('journal_date').belowOrEqual(asOfDate).toArray();
    const accountBalances: Record<string, number> = {};
    entries.forEach(e => {
      const code = e.account_code || 'UNKNOWN';
      if (!accountBalances[code]) accountBalances[code] = 0;
      const debit = e.debit ?? 0;
      const credit = e.credit ?? 0;
      accountBalances[code] += (credit - debit); // for liabilities, credit is positive
    });

    // Dettes Fournisseurs (401)
    const dettesFournisseurs = Math.max(0, accountBalances[ACCOUNT_MAP.SUPPLIERS] ?? 0);

    // Provisions pour impôts (444)
    const provisionsImpots = Math.max(0, accountBalances[ACCOUNT_MAP.INCOME_TAX] ?? 0);

    const totalPassifCT = dettesFournisseurs + provisionsImpots;

    // Capitaux Propres
    const capitalSocial = accountBalances[ACCOUNT_MAP.CAPITAL] ?? 0;
    const settings = getSettings();
    const initialCapital = Number(settings?.initial_capital || 0);
    const finalCapitalSocial = Math.max(capitalSocial, initialCapital);

    // Résultat Net from P&L
    const asDate = new Date(asOfDate);
    const yearStart = new Date(asDate.getFullYear(), 0, 1).toISOString().slice(0, 10);
    const resultPnl = await getDynamicProfitAndLoss(yearStart, asOfDate.slice(0, 10));
    const resultatNet = Number.isFinite(resultPnl.netAfterTaxes) ? resultPnl.netAfterTaxes : 0;

    const totalCapitaux = finalCapitalSocial + resultatNet;
    const totalPassifsEtCapitaux = totalPassifCT + totalCapitaux;

    // Validate accounting identity
    const discrepancy = totalActifs - totalPassifsEtCapitaux;
    const balanced = Math.abs(discrepancy) < 0.01;

    return {
      actifs: {
        actifsCoulants: {
          zelle: Math.round(zelleBalance * 100) / 100,
          moncash: Math.round(moncashBalance * 100) / 100,
          natcash: Math.round(natcashBalance * 100) / 100,
          cam_transfert: Math.round(cam_transfertBalance * 100) / 100,
          western_union: Math.round(western_unionBalance * 100) / 100,
          moneygram: Math.round(moneygamBalance * 100) / 100,
          autre: Math.round(autreBalance * 100) / 100,
          cash: Math.round(cashBalance * 100) / 100,
          totalActifsCirculants: Math.round(totalActifsCirculants * 100) / 100,
        },
        actifsImmobilises: {
          equipements: Math.round(equipementsTotal * 100) / 100,
          mobilier: Math.round(mobilierTotal * 100) / 100,
          totalActifsImmobilises: Math.round(totalActifsImmobilises * 100) / 100,
        },
        totalActifs: Math.round(totalActifs * 100) / 100,
      },
      passifs: {
        passifCourtTerme: {
          dettesFournisseurs: Math.round(dettesFournisseurs * 100) / 100,
          provisionsImpots: Math.round(provisionsImpots * 100) / 100,
          totalPassifCT: Math.round(totalPassifCT * 100) / 100,
        },
      },
      capitaux: {
        capitalSocial: Math.round(finalCapitalSocial * 100) / 100,
        resultatNet: Math.round(resultatNet * 100) / 100,
        totalCapitaux: Math.round(totalCapitaux * 100) / 100,
      },
      totalPassifsEtCapitaux: Math.round(totalPassifsEtCapitaux * 100) / 100,
      discrepancy: Math.round(discrepancy * 100) / 100,
      balanced,
    };
  } catch (err) {
    console.error('Erreur génération bilan détaillé:', err);
    return {
      actifs: {
        actifsCoulants: {
          zelle: 0, moncash: 0, natcash: 0, cam_transfert: 0,
          western_union: 0, moneygram: 0, autre: 0, cash: 0,
          totalActifsCirculants: 0,
        },
        actifsImmobilises: { equipements: 0, mobilier: 0, totalActifsImmobilises: 0 },
        totalActifs: 0,
      },
      passifs: { passifCourtTerme: { dettesFournisseurs: 0, provisionsImpots: 0, totalPassifCT: 0 } },
      capitaux: { capitalSocial: 0, resultatNet: 0, totalCapitaux: 0 },
      totalPassifsEtCapitaux: 0,
      discrepancy: 0,
      balanced: false,
    };
  }
};
