import React from 'react';

interface ErrorOverlayProps {
  isVisible: boolean;
  montant: number;
  soldeActuel: number;
  manquant: number;
  currencySymbol: string;
  onClose: () => void;
}

/**
 * 🔴 Composant d'Alerte Critique Plein Écran
 * Affichage prioritaire pour retraits en caisse impossibles
 * Conforme aux normes de conformité financière stricte
 */
export default function ErrorOverlay({
  isVisible,
  montant,
  soldeActuel,
  manquant,
  currencySymbol,
  onClose,
}: ErrorOverlayProps) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-red-600 text-white p-10 animate-pulse">
      {/* Icône d'alerte */}
      <svg 
        className="w-24 h-24 mb-6 drop-shadow-lg" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
        strokeWidth={1.5}
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
        />
      </svg>

      {/* Titre principal */}
      <h1 className="text-5xl font-black text-center uppercase drop-shadow-lg">
        ERREUR CRITIQUE
      </h1>

      {/* Sous-titre */}
      <p className="text-2xl font-bold mt-8 text-center">
        Fonds physiques insuffisants en caisse
      </p>

      {/* Message détaillé */}
      <div className="bg-red-700 bg-opacity-50 rounded-xl p-6 mt-8 max-w-lg backdrop-blur-sm border-2 border-red-300">
        <p className="text-lg font-semibold text-center mb-6">
          Cette opération ne peut pas être enregistrée.
        </p>

        {/* Tableau des montants */}
        <div className="space-y-3 text-sm">
          <div className="flex justify-between items-center border-b border-red-300 pb-2">
            <span className="font-semibold">Montant demandé :</span>
            <span className="text-xl font-bold">
              {montant.toFixed(2)} {currencySymbol}
            </span>
          </div>
          <div className="flex justify-between items-center border-b border-red-300 pb-2">
            <span className="font-semibold">Solde en caisse :</span>
            <span className="text-xl font-bold text-red-200">
              {soldeActuel.toFixed(2)} {currencySymbol}
            </span>
          </div>
          <div className="flex justify-between items-center bg-red-900 bg-opacity-50 p-3 rounded-lg">
            <span className="font-black text-lg">Manquant :</span>
            <span className="text-2xl font-black text-yellow-300">
              -{manquant.toFixed(2)} {currencySymbol}
            </span>
          </div>
        </div>

        {/* Message de conformité */}
        <p className="text-xs text-red-100 mt-6 text-center font-semibold">
          ⚠️ Règles de conformité financière : Impossible de procéder à un retrait supérieur au solde disponible
        </p>
      </div>

      {/* Actions */}
      <div className="mt-10 flex flex-col gap-3">
        <p className="text-sm text-red-100 text-center font-semibold">
          Veuillez vérifier le solde ou approvisionner la caisse avant de continuer.
        </p>
        <button
          onClick={onClose}
          className="px-12 py-4 bg-white text-red-600 font-black rounded-full text-lg hover:bg-gray-100 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
        >
          ← Retourner à la saisie
        </button>
      </div>

      {/* Footer - Numéro de contrôle */}
      <div className="absolute bottom-4 right-4 text-xs text-red-200 opacity-75">
        <p>Alerte Conformité #{new Date().getTime().toString().slice(-6)}</p>
      </div>
    </div>
  );
}
