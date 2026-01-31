import React, { useEffect, useState } from 'react';
import { getCashFlowStatus } from '@/lib/cashFlowService';

const CashFlowView = ({ startDate, endDate }: { startDate: string; endDate: string }) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    getCashFlowStatus(startDate, endDate).then((res) => {
      const mapped = {
        operating: { in: res.operatingIn, out: res.operatingOut, services: res.flowByService },
        investing: { out: res.investing },
        financing: { in: res.financing },
      };
      setData(mapped);
    }).catch(() => setData(null));
  }, [startDate, endDate]);

  if (!data) return <div className="text-black p-4">Calcul des flux en cours...</div>;

  const netOperating = (data.operating?.in || 0) - (data.operating?.out || 0);
  const netFlow = netOperating - (data.investing?.out || 0) + ((data.financing?.in || 0) - (data.financing?.out || 0));

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* 1. ACTIVITÉS OPÉRATIONNELLES */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-black text-xl font-bold border-b pb-2 mb-4">1. Activités Opérationnelles</h3>
        <div className="space-y-3">
          <div className="flex justify-between text-black">
            <span>Entrées (Dépôts & Commissions)</span>
            <span className="text-green-600 font-bold">+{Number(data.operating?.in || 0).toLocaleString()} G</span>
          </div>

          {/* Détail par Service */}
          <div className="pl-6 space-y-1 border-l-2 border-gray-100">
            {Object.entries(data.operating?.services || {}).map(([service, val]: any) => (
              <div key={service} className="flex justify-between text-sm text-gray-600">
                <span>Flux via {service.toUpperCase()}</span>
                <span>{Number(val || 0).toLocaleString()} G</span>
              </div>
            ))}
          </div>

          <div className="flex justify-between text-black">
            <span>Sorties (Retraits & Charges)</span>
            <span className="text-red-600 font-bold">-{Number(data.operating?.out || 0).toLocaleString()} G</span>
          </div>

          <div className="flex justify-between pt-2 border-t font-bold text-black bg-gray-50 p-2 rounded">
            <span>Flux Net Opérationnel</span>
            <span>{netOperating.toLocaleString()} G</span>
          </div>
        </div>
      </div>

      {/* 2. INVESTISSEMENT & FINANCEMENT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
          <h4 className="text-black font-bold mb-2">2. Investissement</h4>
          <div className="flex justify-between text-black text-sm">
            <span>Achats Équipements</span>
            <span className="text-red-500">-{Number(data.investing?.out || 0).toLocaleString()} G</span>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
          <h4 className="text-black font-bold mb-2">3. Financement</h4>
          <div className="flex justify-between text-black text-sm">
            <span>Apports / Emprunts</span>
            <span className="text-green-500">+{Number(data.financing?.in || 0).toLocaleString()} G</span>
          </div>
        </div>
      </div>

      {/* SYNTHÈSE FINALE */}
      <div className="bg-black p-6 rounded-xl shadow-lg">
        <div className="flex justify-between items-center text-white">
          <div>
            <p className="text-gray-400 text-sm uppercase">Variation Nette de Trésorerie</p>
            <p className="text-2xl font-black">{netFlow.toLocaleString()} G</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Période du {new Date(startDate).toLocaleDateString()}</p>
            <p className="text-xs text-gray-400">au {new Date(endDate).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CashFlowView;
