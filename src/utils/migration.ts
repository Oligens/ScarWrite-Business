import type { AppSettings, TransferAccount } from '@/types/settings';

export const migrateToLuxuryFormat = () => {
  const oldDataRaw = localStorage.getItem('app_settings');
  if (!oldDataRaw) {
    console.log('Initialisation des données par défaut...');
    return;
  }

  try {
    const old = JSON.parse(oldDataRaw);
    if (old.version === '2.0-LUXURY') return;

    console.log('Migration vers le format Luxury en cours...');

    const updatedSettings: AppSettings & { version: string } = {
      caisse_5311: old.caisse_5311 || old.current_cash?.toString() || '0',
      banque_5120: old.banque_5120 || old.current_bank?.toString() || '0',
      current_cash: parseFloat(old.caisse_5311 || old.current_cash || 0) || 0,
      current_bank: parseFloat(old.banque_5120 || old.current_bank || 0) || 0,
      transfer_accounts: (old.transfer_accounts || []).map((svc: any): TransferAccount => ({
        service_id: svc.service_id || svc.id || 'unknown',
        service_name: svc.service_name || svc.name || 'Service',
        balance_digital: parseFloat(svc.balance_digital || 0) || 0,
        balance_cash: parseFloat(svc.balance_cash || 0) || 0,
      })),
      version: '2.0-LUXURY',
    };

    localStorage.setItem('app_settings', JSON.stringify(updatedSettings));
    console.log('Migration terminée avec succès !');
  } catch (error) {
    console.error('Erreur lors de la migration des données :', error);
  }
};
