import { DetailedBalanceSheet } from '@/lib/balanceSheetService';

interface BalanceSheetDisplayProps {
  sheet: DetailedBalanceSheet;
  currency?: string;
}

const formatCurrency = (amount: number, currency: string = 'G'): string => {
  return amount.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' ' + currency;
};

export function BalanceSheetDisplay({ sheet, currency = 'G' }: BalanceSheetDisplayProps) {
  return (
    <div className="p-6 bg-white">
      <h1 className="text-3xl font-bold text-center text-black mb-8">BILAN COMPTABLE</h1>

      <div className="grid grid-cols-2 gap-8">
        {/* ACTIF - LEFT COLUMN */}
        <div className="space-y-6">
          <div className="border-b-2 border-black pb-4">
            <h2 className="text-2xl font-bold text-black mb-4">ACTIF</h2>

            {/* Actifs Circulants */}
            <div className="mb-6 space-y-2">
              <h3 className="text-lg font-bold text-black">Actifs Circulants</h3>
              <div className="pl-4 space-y-1 text-black">
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Zelle</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.zelle, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">MonCash</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.moncash, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">NatCash</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.natcash, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Cam Transfert</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.cam_transfert, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Western Union</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.western_union, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">MoneyGram</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.moneygram, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Caisse (Cash)</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.cash, currency)}</span>
                </div>
                {sheet.actifs.actifsCoulants.autre > 0 && (
                  <div className="flex justify-between font-mono text-sm">
                    <span className="pl-4">Services Autres</span>
                    <span className="font-bold">{formatCurrency(sheet.actifs.actifsCoulants.autre, currency)}</span>
                  </div>
                )}
              </div>
              <div className="flex justify-between font-bold text-black border-t border-gray-400 pt-2 mt-2">
                <span className="pl-4">Total Actifs Circulants</span>
                <span className="font-mono text-lg">{formatCurrency(sheet.actifs.actifsCoulants.totalActifsCirculants, currency)}</span>
              </div>
            </div>

            {/* Actifs Immobilisés */}
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-black">Actifs Immobilisés</h3>
              <div className="pl-4 space-y-1 text-black">
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Équipements</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsImmobilises.equipements, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Mobilier</span>
                  <span className="font-bold">{formatCurrency(sheet.actifs.actifsImmobilises.mobilier, currency)}</span>
                </div>
              </div>
              <div className="flex justify-between font-bold text-black border-t border-gray-400 pt-2 mt-2">
                <span className="pl-4">Total Actifs Immobilisés</span>
                <span className="font-mono text-lg">{formatCurrency(sheet.actifs.actifsImmobilises.totalActifsImmobilises, currency)}</span>
              </div>
            </div>

            {/* Total Actif */}
            <div className="flex justify-between font-bold text-black text-lg border-t-2 border-black pt-4 mt-4">
              <span>TOTAL ACTIF</span>
              <span className="font-mono text-xl">{formatCurrency(sheet.actifs.totalActifs, currency)}</span>
            </div>
          </div>
        </div>

        {/* PASSIF & CAPITAUX - RIGHT COLUMN */}
        <div className="space-y-6">
          <div className="border-b-2 border-black pb-4">
            <h2 className="text-2xl font-bold text-black mb-4">PASSIF & CAPITAUX</h2>

            {/* Passif Court Terme */}
            <div className="mb-6 space-y-2">
              <h3 className="text-lg font-bold text-black">Passif Court Terme</h3>
              <div className="pl-4 space-y-1 text-black">
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Dettes Fournisseurs</span>
                  <span className="font-bold">{formatCurrency(sheet.passifs.passifCourtTerme.dettesFournisseurs, currency)}</span>
                </div>
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Provisions pour Impôts</span>
                  <span className="font-bold">{formatCurrency(sheet.passifs.passifCourtTerme.provisionsImpots, currency)}</span>
                </div>
              </div>
              <div className="flex justify-between font-bold text-black border-t border-gray-400 pt-2 mt-2">
                <span className="pl-4">Total Passif CT</span>
                <span className="font-mono text-lg">{formatCurrency(sheet.passifs.passifCourtTerme.totalPassifCT, currency)}</span>
              </div>
            </div>

            {/* Capitaux Propres */}
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-black">Capitaux Propres</h3>
              <div className="pl-4 space-y-1 text-black">
                <div className="flex justify-between font-mono text-sm">
                  <span className="pl-4">Capital Social</span>
                  <span className="font-bold">{formatCurrency(sheet.capitaux.capitalSocial, currency)}</span>
                </div>
                <div className={`flex justify-between font-mono text-sm ${sheet.capitaux.resultatNet < 0 ? 'text-red-600' : 'text-green-700'}`}>
                  <span className="pl-4">Résultat Net</span>
                  <span className="font-bold">{formatCurrency(sheet.capitaux.resultatNet, currency)}</span>
                </div>
              </div>
              <div className="flex justify-between font-bold text-black border-t border-gray-400 pt-2 mt-2">
                <span className="pl-4">Total Capitaux Propres</span>
                <span className="font-mono text-lg">{formatCurrency(sheet.capitaux.totalCapitaux, currency)}</span>
              </div>
            </div>

            {/* Total Passif & Capitaux */}
            <div className="flex justify-between font-bold text-black text-lg border-t-2 border-black pt-4 mt-4">
              <span>TOTAL PASSIF & CAPITAUX</span>
              <span className="font-mono text-xl">{formatCurrency(sheet.totalPassifsEtCapitaux, currency)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Validation */}
      <div className="mt-8 p-4 bg-gray-100 rounded-lg text-black">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-semibold text-black">Identité Comptable</p>
            <p className={`text-lg font-mono font-bold ${sheet.balanced ? 'text-green-700' : 'text-red-600'}`}>
              {sheet.balanced ? '✓ ÉQUILIBRÉ' : '✗ DÉSÉQUILIBRÉ'}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-black">Écart</p>
            <p className={`text-lg font-mono font-bold ${Math.abs(sheet.discrepancy) < 0.01 ? 'text-green-700' : 'text-red-600'}`}>
              {formatCurrency(Math.abs(sheet.discrepancy), currency)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
