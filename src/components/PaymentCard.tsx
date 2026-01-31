import React from 'react';

export interface PaymentCardProps {
  icon: string;
  label: string;
  balance: number;
  accountCode: '5311' | '512' | '517';
  isSelected: boolean;
  hasInsufficientFunds: boolean;
  onClick: () => void;
  currencySymbol?: string;
}

export const PaymentCard: React.FC<PaymentCardProps> = ({
  icon,
  label,
  balance,
  accountCode,
  isSelected,
  hasInsufficientFunds,
  onClick,
  currencySymbol = 'G',
}) => {
  return (
    <div
      onClick={onClick}
      className={`
        p-4 border-2 rounded-lg cursor-pointer transition-all transform hover:scale-105
        ${isSelected 
          ? 'border-blue-500 bg-blue-50 shadow-lg ring-2 ring-blue-300' 
          : 'border-gray-200 bg-white hover:border-blue-300'
        }
        ${hasInsufficientFunds 
          ? 'border-red-500 bg-red-50 ring-2 ring-red-300 animate-pulse' 
          : ''
        }
      `}
    >
      {/* Icon et Label */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-2xl">{icon}</div>
        <span className="text-xs font-semibold text-gray-500 uppercase">{label}</span>
      </div>

      {/* Solde */}
      <div className={`text-lg font-bold mb-1 ${
        hasInsufficientFunds ? 'text-red-600' : 'text-gray-900'
      }`}>
        {balance.toLocaleString('fr-FR', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        })} {currencySymbol}
      </div>

      {/* Alerte fonds insuffisants */}
      {hasInsufficientFunds && (
        <div className="mt-2 pt-2 border-t border-red-300">
          <span className="text-[11px] text-red-600 font-bold uppercase block">
            ⚠️ Fonds insuffisants
          </span>
        </div>
      )}

      {/* Code compte (gris) */}
      <div className="text-[10px] text-gray-400 mt-2">
        Compte: {accountCode}
      </div>
    </div>
  );
};

export default PaymentCard;
