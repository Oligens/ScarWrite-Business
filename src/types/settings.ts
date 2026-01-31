export interface TransferAccount {
  service_id: string;
  service_name: string;
  balance_digital: number;
  balance_cash: number;
  currency?: string;
}

export interface AppSettings {
  caisse_5311: string;
  banque_5120: string;
  current_cash: number;
  current_bank: number;
  transfer_accounts: TransferAccount[];
  total_creances_411?: number;
  total_dettes_401?: number;
  version?: string;
}
