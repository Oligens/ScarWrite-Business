import React from 'react';

const BilanLine = ({ label, value, code, indent = false }: any) => (
  <div className={`flex justify-between py-1 border-b border-gray-100 ${indent ? 'pl-6' : 'pl-2'}`}>
    <div className="flex flex-col">
      <span className="text-black font-medium">{label}</span>
      {code && <span className="text-gray-500 text-[10px]">Compte {code}</span>}
    </div>
    <span className="text-black font-mono font-bold">{Number(value || 0).toLocaleString()} G</span>
  </div>
);

export const BalanceSheetCascade = ({ data }: { data: any }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 p-8 bg-white rounded-2xl shadow-xl border border-gray-300">
      {/* --- COLONNE ACTIF --- */}
      <div className="space-y-6">
        <h3 className="text-2xl font-black text-black border-b-4 border-blue-600 pb-2">ACTIF</h3>

        {/* Actif Circulant */}
        <div className="space-y-2">
          <h4 className="text-sm font-bold text-blue-800 uppercase tracking-wider">Actifs Circulants (Court Terme)</h4>
          <BilanLine label="Caisse (Espèces)" value={data.caisse} code="5311" indent />
          <BilanLine label="Banque" value={data.banque} code="512" indent />
          <BilanLine label="Mobile Money (Zelle/MonCash...)" value={data.mobileMoney} code="517" indent />
          <BilanLine label="Créances Clients" value={data.creances} code="411" indent />
          <BilanLine label="Stocks Marchandises" value={data.stocks} code="31" indent />
        </div>

        {/* Actif Immobilisé */}
        <div className="space-y-2 pt-4">
          <h4 className="text-sm font-bold text-blue-800 uppercase tracking-wider">Actifs Immobilisés (Long Terme)</h4>
          <BilanLine label="Immobilisations Corporelles" value={data.immos} code="21" indent />
          <BilanLine label="Amortissements" value={data.amortissements} code="28" indent />
        </div>

        <div className="bg-blue-50 p-4 border-l-4 border-blue-600 flex justify-between items-center">
          <span className="text-black font-black text-lg">TOTAL ACTIF</span>
          <span className="text-black font-black text-xl">{Number(data.totalActif || 0).toLocaleString()} G</span>
        </div>
      </div>

      {/* --- COLONNE PASSIF & CAPITAUX --- */}
      <div className="space-y-6">
        <h3 className="text-2xl font-black text-black border-b-4 border-red-600 pb-2">PASSIF & CAPITAUX</h3>

        {/* Passif */}
        <div className="space-y-2">
          <h4 className="text-sm font-bold text-red-800 uppercase tracking-wider">Passif (Dettes Court Terme)</h4>
          <BilanLine label="Fournisseurs" value={data.fournisseurs} code="401" indent />
          <BilanLine label="État (TCA/Impôts)" value={data.taxes} code="44" indent />
        </div>

        {/* Capitaux Propres */}
        <div className="space-y-2 pt-4">
          <h4 className="text-sm font-bold text-red-800 uppercase tracking-wider">Capitaux Propres</h4>
          <BilanLine label="Capital Social" value={data.capital} code="101" indent />
          <BilanLine label="Report à Nouveau (BNR Ex. Précédent)" value={data.bnrPrecedent} code="110" indent />
          <BilanLine label="Résultat Net (Exercice en cours)" value={data.resultat} code="12" indent />
        </div>

        <div className="bg-red-50 p-4 border-l-4 border-red-600 flex justify-between items-center">
          <span className="text-black font-black text-lg">TOTAL PASSIF & CAPITAUX</span>
          <span className="text-black font-black text-xl">{Number(data.totalPassif || 0).toLocaleString()} G</span>
        </div>
      </div>
    </div>
  );
};

export default BalanceSheetCascade;
