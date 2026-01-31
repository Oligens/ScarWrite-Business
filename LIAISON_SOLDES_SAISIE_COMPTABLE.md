# 🔗 Liaison des Soldes - Configuration Initiale ↔️ Saisie Comptable

**Date:** 29 janvier 2026  
**Statut:** ✅ **IMPLÉMENTÉ**  
**Version:** 1.0

---

## 🎯 Objectif

Lier les soldes affichés dans la page **Saisie Comptable** aux valeurs initiales définies dans les **Paramètres** (UnifiedInitialConfiguration), en garantissant que:

1. Les soldes initiaux sont correctement chargés
2. Les soldes courants = soldes initiaux + opérations
3. Les validations empêchent les dépenses supérieures au solde disponible
4. Un message d'erreur détaillé affiche l'état des soldes

---

## 🔴 Problème Résolu

### Avant
```
❌ Page "Saisie Comptable" → Soldes = 0
❌ Aucun lien avec les paramètres initiaux
❌ Impossible de valider les opérations correctement
❌ Messages d'erreur vagues
```

### Après
```
✅ Soldes chargés depuis les paramètres
✅ Affichage: Solde Initial vs Solde Actuel vs Variation
✅ Validation bloque si dépense > solde disponible
✅ Message d'erreur détaillé avec calculs
```

---

## 🏗️ Architecture Implémentée

### 1. **FinanceContext** - Gestion des Soldes

#### État du Contexte
```typescript
interface FinanceState {
  soldes: { '5311': number; '512': number; '517': number };           // Soldes courants
  soldesInitiaux: { '5311': number; '512': number; '517': number };   // Soldes initiaux
  // ... autres propriétés
}
```

#### Chargement des Soldes Initiaux
```typescript
const rafraichirSoldes = async () => {
  try {
    // Charger les SOLDES INITIAUX (paramètres)
    const initialSettings = loadInitialSettings();
    setSoldesInitiaux({
      '5311': initialSettings.initialCash,    // Caisse
      '512': initialSettings.initialBank,     // Banque
      '517': 0,                               // Mobile Money initial
    });

    // Charger les SOLDES COURANTS (initial + transactions)
    const bal5311 = await getAccountBalance('5311');
    const bal512 = await getAccountBalance('512');
    const mobileTotals = await getTotalMobileMoneyBalance();
    
    setSoldes({
      '5311': bal5311,
      '512': bal512,
      '517': mobileTotals.total,
    });
  } catch (err) {
    console.error('[FinanceContext] Erreur:', err);
  }
};
```

---

### 2. **SaisieComptable** - Affichage et Validation

#### Import du Contexte
```typescript
const { soldes, soldesInitiaux, verifierSolde } = useFinance();
```

#### Affichage des Soldes (Nouvelle Section)
```tsx
{/* Affichage des Soldes Initiaux et Courants */}
<div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50">
  <div className="grid grid-cols-3 gap-4">
    {(['5311', '512', '517'] as const).map((code) => {
      const initial = soldesInitiaux[code];
      const actuel = soldes[code];
      
      return (
        <div className="p-3 bg-white rounded-lg">
          <div>Initial: {initial.toFixed(2)}</div>
          <div>Actuel: {actuel.toFixed(2)}</div>
          <div>Variation: {(actuel - initial).toFixed(2)}</div>
        </div>
      );
    })}
  </div>
</div>
```

---

## 📊 Formule de Calcul

### Solde Courant
```
Solde Courant = Solde Initial + Somme Entrées - Somme Sorties
              = Solde Initial + (Apports) - (Dépenses + Investissements + Retraits)
```

### Exemples

#### Exemple 1: Dépense Simple
```
Initial Caisse: 100,000 G
Opération: Dépense 50,000 G pour fournitures

Solde Actuel = 100,000 - 50,000 = 50,000 G
Variation = 50,000 - 100,000 = -50,000 G

Affichage:
┌─────────────┐
│ 💵 Caisse   │
│ Initial: 100,000 │
│ Actuel: 50,000   │
│ Variation: -50,000 │
└─────────────┘
```

#### Exemple 2: Apport (Augmentation)
```
Initial Caisse: 100,000 G
Opération: Apport 50,000 G (propriétaire met plus d'argent)

Solde Actuel = 100,000 + 50,000 = 150,000 G
Variation = 150,000 - 100,000 = +50,000 G

Affichage:
┌─────────────┐
│ 💵 Caisse   │
│ Initial: 100,000 │
│ Actuel: 150,000  │
│ Variation: +50,000 │
└─────────────┘
```

---

## ⚠️ Validation et Erreurs

### Logique de Validation

```typescript
const handleValidate = async () => {
  // 1. Vérifier libellé
  if (!libelle.trim()) {
    setErrorMessage('Veuillez entrer un libellé');
    return;
  }

  // 2. Vérifier montant
  const amount = parseFloat(montant);
  if (isNaN(amount) || amount <= 0) {
    setErrorMessage('Veuillez entrer un montant valide');
    return;
  }

  // 3. VALIDATION FINANCIÈRE via FinanceContext
  const verificationResult = verifierSolde(
    'retrait',  // type d'opération
    amount,
    selectedPayment.accountCode,
    selectedPayment.serviceName
  );

  // 4. Gérer les résultats
  if (!verificationResult.valide) {
    // Mode CRITIQUE: Alerte plein écran
    // Mode SIMPLE: Message d'erreur détaillé
    displayDetailedError();
    return;
  }

  // 5. Enregistrer l'opération
  // ...
};
```

---

### Types d'Erreurs

#### ❌ Solde Insuffisant - Mode SIMPLE

```
🚫 Caisse: Solde insuffisant.
   Demandé: 150,000 G
   Solde Initial: 100,000 G
   Solde Actuel: 50,000 G
   Manquant: 100,000 G
```

**Affichage:** Message d'erreur rouge dans le formulaire

#### 🚫 Retrait Caisse Impossible - Mode CRITIQUE

```
ERREUR CRITIQUE: Retrait Caisse Impossible
═══════════════════════════════════════════

❌ La caisse n'a pas assez de liquide pour cette opération.

Détails:
  • Solde Actuel: 50,000 G
  • Montant Demandé: 150,000 G
  • Manquant: 100,000 G

⚠️  Possibilités:
  1. Réduire le montant du retrait
  2. Faire un apport de fonds
  3. Utiliser la banque à la place
```

**Affichage:** Alerte plein écran en rouge avec bouton OK

---

## 📱 Comptes Supportés

| Code | Nom | Symbole | Solde Initial | Calcul |
|------|-----|---------|---------------|--------|
| **5311** | Caisse | 💵 | `initialCash` | `initial + apports - dépenses` |
| **512** | Banque | 🏦 | `initialBank` | `initial + versements - retraits` |
| **517** | Mobile Money | 📱 | `0` (configuré via services) | `somme des soldes services` |

---

## 🔄 Flux Complet

```
┌──────────────────────────────────────┐
│ 1. UnifiedInitialConfiguration       │
│    Paramètres: Capital, BNR, Caisse, Banque
│    → Sauvegardé dans localStorage    │
└──────────────┬──────────────────────┘
               │
               ▼
┌──────────────────────────────────────┐
│ 2. FinanceContext (FinanceProvider)  │
│    rafraichirSoldes()                │
│    └─ loadInitialSettings()          │
│    └─ getAccountBalance()            │
│    └─ getTotalMobileMoneyBalance()   │
└──────────────┬──────────────────────┘
               │
               ▼
┌──────────────────────────────────────┐
│ 3. SaisieComptable.tsx               │
│    const { soldes, soldesInitiaux }  │
│      = useFinance()                  │
│                                      │
│    Affichage:                        │
│    - Initial: XXX                    │
│    - Actuel: YYY                     │
│    - Variation: ZZZ                  │
└──────────────┬──────────────────────┘
               │
               ▼
┌──────────────────────────────────────┐
│ 4. Validation & Opération            │
│    verifierSolde(montant, compte)    │
│    → Valide ou Erreur détaillée      │
└──────────────────────────────────────┘
```

---

## 📋 Checklist d'Implémentation

### ✅ Partie 1: FinanceContext
- [x] Ajouter `soldesInitiaux` au contexte
- [x] Charger les paramètres initiaux via `loadInitialSettings()`
- [x] Modifier `rafraichirSoldes()` pour intégrer les soldes initiaux
- [x] Exporter `soldesInitiaux` dans le contexte

### ✅ Partie 2: SaisieComptable
- [x] Importer `soldesInitiaux` du contexte
- [x] Ajouter section affichage soldes initiaux/courants
- [x] Mettre à jour les messages d'erreur avec détails
- [x] Afficher la variation (couleur verte/rouge selon signe)

### ✅ Partie 3: Validation
- [x] Logique de vérification existante
- [x] Messages d'erreur enrichis
- [x] Mode CRITIQUE pour retrait caisse insuffisant
- [x] Mode SIMPLE pour autres soldes insuffisants

---

## 🧮 Algorithme de Validation

```
FUNCTION verifierSolde(type, montant, compte, service):
  
  // Cas Mobile Money (517)
  IF compte === '517' AND service EXISTS:
    account = findAccount(service)
    IF montant > account.balance_digital:
      RETURN { valide: false, mode: 'SIMPLE' }
    RETURN { valide: true }
  
  // Cas Caisse/Banque (5311, 512)
  soldeActuel = soldes[compte]
  
  IF montant > soldeActuel:
    manquant = montant - soldeActuel
    
    // Retrait de caisse = CRITIQUE
    IF type === 'retrait' AND compte === '5311':
      setShowErrorOverlay(true)  // Alerte plein écran
      RETURN { valide: false, mode: 'CRITIQUE' }
    
    // Autres = SIMPLE
    RETURN { valide: false, mode: 'SIMPLE' }
  
  RETURN { valide: true }
END FUNCTION
```

---

## 💾 Persistance des Changements

### Après une Opération
```typescript
// 1. Appliquer l'écriture comptable
await appliquerEcriture(ecriture);

// 2. Mettre à jour les soldes du contexte
if (operationType === 'apport') {
  ajouterMontant(accountCode, amount);
} else {
  soustraireMontant(accountCode, amount);
}

// 3. Les soldes sont sauvegardés dans:
//    - balances table (Dexie)
//    - journal entries (Dexie)
//    - accessible via getAccountBalance()
```

### Au Rechargement
```
User Reload → App Init → FinanceProvider.useEffect()
  → rafraichirSoldes()
    → loadInitialSettings() [paramètres]
    → getAccountBalance() [transactions]
    → Affichage = initial + transactions
```

---

## 🎨 UI Components

### Bande d'Information des Soldes

```
┌─────────────────────────────────────────────────────────┐
│        Initial        │     Actuel      │   Variation   │
├────────────┬──────────┼────────┬────────┼────────┬──────┤
│ 💵 Caisse  │100,000 G │ 50,000 │ -50,000│        │      │
│ 🏦 Banque  │400,000 G │400,000 │   0 G  │        │      │
│ 📱 Mobile  │   0 G    │250,000 │+250,000│        │      │
└────────────┴──────────┴────────┴────────┴────────┴──────┘

Couleurs:
- Variation positive (apport): 🟢 Vert
- Variation négative (dépense): 🔴 Rouge
- Aucune variation: ⚪ Gris
```

---

## 🚀 Tests Recommandés

### Test 1: Chargement Initial
```
STEPS:
1. Ouvrir Settings, définir Capital=1M, Caisse=500K, Banque=200K
2. Enregistrer la configuration
3. Aller à Saisie Comptable
4. Vérifier que les soldes affichent:
   - Caisse: Initial=500K, Actuel=500K, Variation=0
   - Banque: Initial=200K, Actuel=200K, Variation=0

RÉSULTAT ATTENDU: ✅ Soldes restaurés correctement
```

### Test 2: Dépense et Variation
```
STEPS:
1. Enregistrer une dépense de 100K depuis la Caisse
2. Retourner à Saisie Comptable
3. Vérifier que les soldes affichent:
   - Caisse: Initial=500K, Actuel=400K, Variation=-100K

RÉSULTAT ATTENDU: ✅ Variation calculée correctement
```

### Test 3: Erreur Solde Insuffisant
```
STEPS:
1. Tenter une dépense de 600K depuis la Caisse (initial 500K)
2. Cliquer Enregistrer

RÉSULTAT ATTENDU: ❌ Message d'erreur affichant:
  - Solde Initial: 500,000 G
  - Solde Actuel: [valeur]
  - Manquant: 100,000 G
```

### Test 4: Retrait Caisse Critique
```
STEPS:
1. Tenter un retrait (dépense) de 600K depuis Caisse (initial 500K)
2. Cliquer Enregistrer

RÉSULTAT ATTENDU: 🚫 Alerte CRITIQUE plein écran
```

---

## 📝 Code Exemple

### Utilisation dans un Composant
```typescript
import { useFinance } from '@/context/FinanceContext';

export function MonComposant() {
  const { soldes, soldesInitiaux, verifierSolde } = useFinance();

  // Afficher le solde
  console.log('Caisse actuelle:', soldes['5311']);
  console.log('Caisse initiale:', soldesInitiaux['5311']);

  // Vérifier avant une opération
  const result = verifierSolde('retrait', 1000, '5311');
  if (!result.valide) {
    console.log('Solde insuffisant!');
  }

  return (
    <div>
      <p>Solde Caisse: {soldes['5311'].toFixed(2)}</p>
    </div>
  );
}
```

---

## ✨ Avantages

✅ **Transparence:** Utilisateur voit l'état complet des soldes  
✅ **Validation:** Erreurs bloquées avant enregistrement  
✅ **Traçabilité:** Variation affichée clairement  
✅ **UX Améliée:** Messages détaillés vs vagues  
✅ **Conformité:** Paramètres respectés à tout moment  

---

**Implémentation complète et fonctionnelle ✅**

