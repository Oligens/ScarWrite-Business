import React, { useState, useEffect } from 'react';
import type { TransferType } from '@/lib/database';
import { useFinance } from '@/context/FinanceContext';

export type SelectedPayment = { accountCode: string; serviceName?: TransferType | string };

const MOBILE_SERVICES: TransferType[] = ['zelle','moncash','natcash','cam_transfert','western_union','moneygram','autre'];

const PaymentSelector = ({ value, onChange }: { value?: SelectedPayment; onChange: (s: SelectedPayment) => void }) => {
  const { soldes, transferAccounts } = useFinance();
  const [selected, setSelected] = useState<SelectedPayment>(value || { accountCode: '5311' });

  const setAccount = (accountCode: string) => {
    const next = { accountCode } as SelectedPayment;
    setSelected(next);
    onChange(next);
  };

  const getDisplayBalance = (accountCode: string, serviceName?: string) => {
    if (accountCode === '5311') return soldes['5311'].toFixed(2);
    if (accountCode === '512') return soldes['512'].toFixed(2);
    if (accountCode === '517' && serviceName) {
      const account = transferAccounts.find(a => a.service_id === serviceName);
      return account ? account.balance_digital.toFixed(2) : '0.00';
    }
    return '0.00';
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button 
          type="button" 
          onClick={() => setAccount('5311')} 
          className={`px-3 py-2 rounded border text-sm font-medium transition-colors ${
            selected.accountCode === '5311' 
              ? 'border-blue-500 bg-blue-50 text-blue-900' 
              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          💵 Caisse<br/><span className="text-xs">{getDisplayBalance('5311')} HTG</span>
        </button>
        <button 
          type="button" 
          onClick={() => setAccount('512')} 
          className={`px-3 py-2 rounded border text-sm font-medium transition-colors ${
            selected.accountCode === '512' 
              ? 'border-blue-500 bg-blue-50 text-blue-900' 
              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          🏦 Banque<br/><span className="text-xs">{getDisplayBalance('512')} HTG</span>
        </button>
        <button 
          type="button" 
          onClick={() => setAccount('517')} 
          className={`px-3 py-2 rounded border text-sm font-medium transition-colors ${
            selected.accountCode === '517' 
              ? 'border-blue-500 bg-blue-50 text-blue-900' 
              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          📱 Mobile Money<br/><span className="text-xs">{getDisplayBalance('517', selected.serviceName as string)} HTG</span>
        </button>
      </div>

      {selected.accountCode === '517' && (
        <div className="mt-2 p-3 bg-blue-50 rounded border border-blue-200">
          <label className="block text-sm font-semibold text-gray-700 mb-2">Service Mobile</label>
          <select 
            className="w-full p-2 border border-gray-300 rounded text-gray-900 font-medium" 
            defaultValue={String(value?.serviceName || 'moncash')} 
            onChange={(e) => { 
              const svc = e.target.value as TransferType; 
              const next = { accountCode: '517', serviceName: svc }; 
              setSelected(next); 
              onChange(next); 
            }}
          >
            {MOBILE_SERVICES.map(s => {
              const account = transferAccounts.find(a => a.service_id === s);
              const balance = account ? account.balance_digital.toFixed(2) : '0.00';
              return (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' ')} - {balance} {account?.currency || 'HTG'}
                </option>
              );
            })}
          </select>
        </div>
      )}
    </div>
  );
};

export default PaymentSelector;
