import * as React from "react";
import { TransferType } from "@/lib/storage";
import { getTransferTypeName } from "./TransferTypeSelector";

interface ServiceBalanceDisplayProps {
  transferType: TransferType;
  customTypeName?: string;
  balances: { cash: number; digital: number };
  previewBalances?: { cash: number; digital: number }; // Balances after operation
  isInsufficientBalance?: boolean; // Warning flag
  senderName?: string | null;
  receiverName?: string | null;
}

/**
 * Affiche les balances CASH et NUMÉRIQUE du service sélectionné
 * avec optionnellement les balances "après l'opération"
 */
export function ServiceBalanceDisplay({ 
  transferType, 
  customTypeName, 
  balances,
  previewBalances,
  isInsufficientBalance = false,
  senderName,
  receiverName
}: ServiceBalanceDisplayProps) {
  const serviceName = getTransferTypeName(transferType, customTypeName);
  const settings = { currency_symbol: 'GDES' };
  
  const totalBalance = balances.cash + balances.digital;
  const hasPreview = previewBalances !== undefined;
  const previewTotal = hasPreview ? (previewBalances.cash + previewBalances.digital) : 0;

  return (
    <div className={`p-4 rounded-lg border-2 space-y-4 transition-all ${
      isInsufficientBalance 
        ? 'bg-red-50 border-red-300' 
        : 'bg-gradient-to-br from-emerald-50 to-blue-50 border-emerald-200'
    }`}>
      {/* Service Name Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-700">💼 Service sélectionné</h3>
        <span className="text-lg font-bold text-emerald-700">{serviceName}</span>
      </div>

      {/* Current Balances */}
      <div className="grid grid-cols-2 gap-3">
        {/* Cash Balance */}
        <div className="p-3 rounded-lg bg-white border-2 border-amber-200 shadow-sm">
          <p className="text-xs font-bold text-amber-700 mb-1">💳 Balance CASH</p>
          <p className="text-xl font-bold text-amber-900">
            {balances.cash.toLocaleString('fr-FR', { 
              minimumFractionDigits: 2, 
              maximumFractionDigits: 2 
            })}
          </p>
          <p className="text-xs text-amber-600 mt-1">{settings.currency_symbol}</p>
          <p className="text-xs text-slate-500 mt-2">Expéditeur: <span className="font-semibold text-slate-700">{senderName || '-'}</span></p>
        </div>

        {/* Digital Balance */}
        <div className="p-3 rounded-lg bg-white border-2 border-blue-200 shadow-sm">
          <p className="text-xs font-bold text-blue-700 mb-1">💎 Balance NUMÉRIQUE</p>
          <p className="text-xl font-bold text-blue-900">
            {balances.digital.toLocaleString('fr-FR', { 
              minimumFractionDigits: 2, 
              maximumFractionDigits: 2 
            })}
          </p>
          <p className="text-xs text-blue-600 mt-1">{settings.currency_symbol}</p>
        </div>
      </div>

      {/* Total Balance */}
      <div className="p-3 rounded-lg bg-gradient-to-r from-emerald-100 to-blue-100 border border-emerald-300">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700">💰 Solde Total (Avant)</span>
          <span className="text-lg font-bold text-emerald-900">
            {totalBalance.toLocaleString('fr-FR', { 
              minimumFractionDigits: 2, 
              maximumFractionDigits: 2 
            })} {settings.currency_symbol}
          </span>
        </div>
      </div>

      {/* Preview Balances (After Operation) */}
      {hasPreview && (
        <>
          <div className="border-t-2 border-slate-200 pt-4">
            <h4 className="text-sm font-bold text-slate-700 mb-3">📊 Aperçu Après Opération</h4>
            
            <div className="grid grid-cols-2 gap-3">
              {/* Preview Cash */}
              <div className={`p-3 rounded-lg border-2 shadow-sm transition-all ${
                previewBalances.cash < 0
                  ? 'bg-red-100 border-red-400'
                  : 'bg-yellow-100 border-yellow-300'
              }`}>
                <p className="text-xs font-bold text-amber-800 mb-1">💳 Après Cash</p>
                <p className={`text-lg font-bold ${previewBalances.cash < 0 ? 'text-red-900' : 'text-amber-900'}`}>
                  {previewBalances.cash.toLocaleString('fr-FR', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  })}
                </p>
                <p className="text-xs mt-1 font-semibold">
                  {previewBalances.cash >= balances.cash ? '📈 +' : '📉 '}
                  {Math.abs(previewBalances.cash - balances.cash).toLocaleString('fr-FR', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  })}
                </p>
                <p className="text-xs text-slate-500 mt-2">Bénéficiaire: <span className="font-semibold text-slate-700">{receiverName || '-'}</span></p>
              </div>

              {/* Preview Digital */}
              <div className={`p-3 rounded-lg border-2 shadow-sm transition-all ${
                previewBalances.digital < 0
                  ? 'bg-red-100 border-red-400'
                  : 'bg-cyan-100 border-cyan-300'
              }`}>
                <p className="text-xs font-bold text-blue-800 mb-1">💎 Après Numérique</p>
                <p className={`text-lg font-bold ${previewBalances.digital < 0 ? 'text-red-900' : 'text-blue-900'}`}>
                  {previewBalances.digital.toLocaleString('fr-FR', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  })}
                </p>
                <p className="text-xs mt-1 font-semibold">
                  {previewBalances.digital >= balances.digital ? '📈 +' : '📉 '}
                  {Math.abs(previewBalances.digital - balances.digital).toLocaleString('fr-FR', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  })}
                </p>
              </div>
            </div>

            {/* Preview Total */}
            <div className="p-3 rounded-lg bg-gradient-to-r from-yellow-100 to-cyan-100 border border-yellow-400 mt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">💰 Solde Total (Après)</span>
                <span className={`text-lg font-bold ${previewTotal < 0 ? 'text-red-900' : 'text-emerald-900'}`}>
                  {previewTotal.toLocaleString('fr-FR', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  })} {settings.currency_symbol}
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Warning for Insufficient Balance */}
      {isInsufficientBalance && (
        <div className="p-3 rounded-lg bg-red-100 border-2 border-red-400">
          <p className="text-sm font-bold text-red-900">
            ⚠️ Solde insuffisant pour cette opération
          </p>
          <p className="text-xs text-red-700 mt-1">
            Veuillez vérifier les montants et soldes disponibles
          </p>
        </div>
      )}

      {/* Info */}
      <p className="text-xs text-slate-600 mt-2">
        ✓ Ces montants sont mises à jour en temps réel depuis les paramètres
      </p>
    </div>
  );
}
