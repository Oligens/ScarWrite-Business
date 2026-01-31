# 🎨 APERÇU VISUEL - Configuration Mobile Money (517)

**Date:** 29 janvier 2026

---

## 📱 Page Paramètres - Vue Complète

```
╔═══════════════════════════════════════════════════════════════╗
║                         PARAMÈTRES                            ║
║                                                               ║
║               🧠 Profil Entreprise (Le Cerveau)              ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║  Type d'entité: [Entreprise Individuelle ▼]                 ║
║  Nom entreprise: [ScarWrite Haiti.............]              ║
║                                                               ║
║              [🔒 Sauvegarder le Profil]                      ║
║                                                               ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║            ⚖️ Configuration Comptable Initiale                ║
║            Année fiscale : 2025 - 2026                       ║
║                                                               ║
║ ┌──────────────────────┬──────────────────────────────────┐  ║
║ │  FONDS DE DÉPART     │  DISPONIBILITÉS INITIALES        │  ║
║ ├──────────────────────┼──────────────────────────────────┤  ║
║ │ Capital Initial (101)│ Solde Caisse Espèces (5311)      │  ║
║ │ [  1,000,000  ]      │ [    100,000     ]               │  ║
║ │                      │                                   │  ║
║ │ BNR Exercice Préc... │ Solde Banque Initial (512)       │  ║
║ │ [      0      ]      │ [    400,000     ]               │  ║
║ │                      │                                   │  ║
║ │                      │ Solde Mobile Money Initial (517) │  ║
║ │                      │ [    500,000     ]               │  ║
║ │                      │ 💬 Somme Zelle, MonCash, etc.   │  ║
║ └──────────────────────┴──────────────────────────────────┘  ║
║                                                               ║
║  Validation : Total Actifs = Total Passifs                   ║
║  ✅ OK (1,000,000 = 1,000,000)                              ║
║                                                               ║
║         [⚫ Enregistrer la Configuration Initiale]           ║
║                                                               ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║   💳 Configuration des Services de Transfert (517)           ║
║                                                               ║
║   Configurez le solde initial pour chaque service de         ║
║   transfert.                                                  ║
║   ✓ Chaque service a son propre solde NUMÉRIQUE et CASH     ║
║   ✓ Le solde NUMÉRIQUE sera utilisé pour les opérations    ║
║                                                               ║
║  ┌──────────────┬──────────────┬──────────────┬─────┬─────┐  ║
║  │ Service      │ Numérique    │ Cash         │ Dev │ Act │  ║
║  ├──────────────┼──────────────┼──────────────┼─────┼─────┤  ║
║  │ 💜 Zelle     │   200,000    │    50,000    │HTG  │ 📝  │  ║
║  │ 🟠 MonCash   │   300,000    │   100,000    │HTG  │ 📝  │  ║
║  │ 🟢 NatCash   │   200,000    │   100,000    │HTG  │ 📝  │  ║
║  │ ⚫ Cam Tr.   │   150,000    │    50,000    │HTG  │ 📝  │  ║
║  │ 🟡 Western U │   100,000    │         0    │USD  │ 📝  │  ║
║  │ 🔴 MoneyGram │    50,000    │    50,000    │USD  │ 📝  │  ║
║  │ ⚪ Autre      │         0    │         0    │HTG  │ 📝  │  ║
║  └──────────────┴──────────────┴──────────────┴─────┴─────┘  ║
║                                                               ║
║  ┌──────────────────────────────────────────────────────┐   ║
║  │ Total Numérique:  1,000,000                          │   ║
║  │ Total Cash:         350,000                          │   ║
║  │ ───────────────────────────                          │   ║
║  │ TOTAL 517:        1,350,000                          │   ║
║  └──────────────────────────────────────────────────────┘   ║
║                                                               ║
║  📌 Important: Assurez-vous que le Total 517 correspond     ║
║     au "Solde Mobile Money Initial (517)" saisi en haut.    ║
║                                                               ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║                     🔐 Sécurité                              ║
║                                                               ║
║  Définir un code PIN                                        ║
║  [Minimum 4 caractères]   [🔒 Définir le PIN]              ║
║                                                               ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║                      📤 Données                              ║
║                                                               ║
║    [⬇️ Exporter la sauvegarde]  [⬆️ Importer une sauve]    ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
```

---

## 🖱️ Interaction Modifier Service

### État 1: Normal (Voir)
```
┌───────────────┬──────────────┬──────────────┬─────┬───────┐
│ 🟠 MonCash    │   300,000    │   100,000    │HTG  │ 📝    │
│               │              │              │     │Modif. │
└───────────────┴──────────────┴──────────────┴─────┴───────┘
```

### État 2: Édition (Après clic "Modifier")
```
┌───────────────┬──────────────┬──────────────┬─────┬───────┐
│ 🟠 MonCash    │ [  300,000 ] │ [  100,000 ] │ [HTG▼] │✅ ❌ │
│               │ (focus)      │ (focus)      │    │Valider Annuler
└───────────────┴──────────────┴──────────────┴─────┴───────┘

Modifications possibles:
- Solde numérique: 300,000 → ?
- Solde cash: 100,000 → ?
- Devise: HTG → [USD | EUR | CAD | ...]
```

### État 3: Après Valider
```
┌───────────────┬──────────────┬──────────────┬─────┬───────┐
│ 🟠 MonCash    │   350,000    │    50,000    │USD  │ 📝    │
│               │ (mis à jour) │ (mis à jour) │(mis) │Modif. │
└───────────────┴──────────────┴──────────────┴─────┴───────┘

✅ Toast: "Solde mis à jour"
```

---

## 📊 Totaux Dynamiques

### Avant Modification
```
┌──────────────────────────────────────────────────────┐
│ Total Numérique: 1,000,000                           │
│ Total Cash:        350,000                           │
│ ──────────────────────────────────                   │
│ TOTAL 517:       1,350,000                           │
└──────────────────────────────────────────────────────┘
```

### Après Modification (Zelle: 200K num + 50K cash → 100K num + 100K cash)
```
┌──────────────────────────────────────────────────────┐
│ Total Numérique:   900,000 (baisse de 100K)          │
│ Total Cash:        450,000 (hausse de 100K)          │
│ ──────────────────────────────────────────────────   │
│ TOTAL 517:       1,350,000 (inchangé)                │
└──────────────────────────────────────────────────────┘
```

---

## 🔄 Flux Opération Réelle

### Scénario: Vente de produit via MonCash

```
╔═════════════════════════════════════════════════════════╗
║  SAISIE COMPTABLE - Vente de Produit                   ║
╠═════════════════════════════════════════════════════════╣
║                                                         ║
║  Type d'opération: [Vente ▼]                           ║
║  Date: [29/01/2026]                                    ║
║  Montant: [1,000]                                      ║
║  Devise: [HTG]                                         ║
║                                                         ║
║  Source paiement:                                      ║
║    ⭕ 5311 Caisse         (Solde: 100,000)            ║
║    ⭕ 512 Banque          (Solde: 400,000)            ║
║    🔵 517 Mobile Money    (Solde: 1,350,000)          ║
║                                                         ║
║  Service (si 517): [MonCash ▼]                         ║
║                    💬 Solde numérique: 300,000 HTG    ║
║                                                         ║
║  Description: [Vente produits digitaux.............]   ║
║                                                         ║
║              [💾 ENREGISTRER L'OPÉRATION]             ║
║                                                         ║
╚═════════════════════════════════════════════════════════╝
                         │
                         ▼
         ✅ Vérification: 300,000 >= 1,000 ✓
         ✅ Opération autorisée
         ✅ Montant saisi: 1,000 HTG
         ✅ Service sélectionné: MonCash
         ✅ Solde suffisant confirmé
                         │
                         ▼
╔═════════════════════════════════════════════════════════╗
║  MISE À JOUR DES SOLDES                               ║
╠═════════════════════════════════════════════════════════╣
║                                                         ║
║  AVANT:                                                ║
║  MonCash: 300,000 digital + 100,000 cash = 400,000    ║
║                                                         ║
║  OPÉRATION: Vente 1,000 HTG                           ║
║  └─ Décrémenter balance_digital: 300,000 - 1,000     ║
║                                                         ║
║  APRÈS:                                                ║
║  MonCash: 299,000 digital + 100,000 cash = 399,000    ║
║                                                         ║
║  517 Total: 1,350,000 - 1,000 = 1,349,000            ║
║                                                         ║
╚═════════════════════════════════════════════════════════╝
                         │
                         ▼
╔═════════════════════════════════════════════════════════╗
║  ÉCRITURE COMPTABLE CRÉÉE                             ║
╠═════════════════════════════════════════════════════════╣
║                                                         ║
║  Date: 29/01/2026                                      ║
║  Description: Vente via MonCash                        ║
║                                                         ║
║  ┌──────────────────────────────────────────┐         ║
║  │ Compte      │ Débit  │ Crédit │ Devise  │         ║
║  ├──────────────────────────────────────────┤         ║
║  │ 517 (Mobile)│ 1,000  │        │ HTG     │         ║
║  │ 701 (Vente) │        │ 1,000  │ HTG     │         ║
║  └──────────────────────────────────────────┘         ║
║                                                         ║
║  Journal: Transferts                                   ║
║  Type: transfert                                       ║
║                                                         ║
╚═════════════════════════════════════════════════════════╝
                         │
                         ▼
      ✅ SUCCÈS - Notification Toast
      ✅ Solde MonCash: 299,000 HTG
      ✅ Écriture enregistrée
      ✅ UI actualisée
```

---

## 🚫 Erreur: Solde Insuffisant

```
╔═════════════════════════════════════════════════════════╗
║  SAISIE COMPTABLE - Achat via Zelle                    ║
╠═════════════════════════════════════════════════════════╣
║                                                         ║
║  Source paiement: 517 Mobile Money                     ║
║  Service: [Zelle ▼]                                    ║
║           💬 Solde numérique: 200,000 HTG              ║
║                                                         ║
║  Montant: [500,000]  ← MONTANT SAISI                  ║
║                                                         ║
║              [💾 ENREGISTRER L'OPÉRATION]             ║
║                                                         ║
╚═════════════════════════════════════════════════════════╝
                         │
                         ▼
         ❌ Vérification: 200,000 < 500,000 ✗
         ❌ Solde insuffisant
         ❌ Le cash ne peut pas être utilisé
                         │
                         ▼
╔═════════════════════════════════════════════════════════╗
║  ❌ ERREUR - OPÉRATION BLOQUÉE                         ║
╠═════════════════════════════════════════════════════════╣
║                                                         ║
║  🚫 Solde Numérique insuffisant sur Zelle.            ║
║     Le cash associé ne peut pas être utilisé pour     ║
║     cette opération.                                   ║
║                                                         ║
║  Montant demandé: 500,000 HTG                         ║
║  Solde numérique Zelle: 200,000 HTG                  ║
║  Manquant: 300,000 HTG                               ║
║                                                         ║
║  Suggestions:                                          ║
║  1️⃣ Réduire le montant à max. 200,000 HTG            ║
║  2️⃣ Convertir cash → numérique (Menu retrait)        ║
║  3️⃣ Utiliser un autre service                        ║
║                                                         ║
║                    [🔄 Fermer]                         ║
║                                                         ║
╚═════════════════════════════════════════════════════════╝
```

---

## 💬 Messages Toast

### ✅ Succès
```
┌──────────────────────────────────────────┐
│ ✅ Solde mis à jour                      │
│    MonCash: 350K numérique, 50K cash    │
│    Devise: USD                           │
└──────────────────────────────────────────┘
   (Auto-fermeture après 3 secondes)
```

### ❌ Erreur
```
┌──────────────────────────────────────────┐
│ ❌ Erreur                                │
│    Impossible de sauvegarder             │
│    Vérifiez votre connexion.             │
└──────────────────────────────────────────┘
```

---

## 📱 Responsive Mobile

```
┌─────────────┐
│ Paramètres  │
├─────────────┤
│             │
│ ⚖️ Config   │
│   Initiale  │
│             │
│ Capital:    │
│ [1000000]   │
│             │
│ Caisse:     │
│ [100000]    │
│             │
│ Banque:     │
│ [400000]    │
│             │
│ Mobile:     │
│ [500000]    │
│             │
│ [Enregis]   │
│             │
│ 💳 Services │
│             │
│ 💜 Zelle    │
│ Num: 200K   │
│ Cash: 50K   │
│ Dev: HTG    │
│ [Modifier]  │
│             │
│ 🟠 MonCash  │
│ Num: 300K   │
│ Cash: 100K  │
│ Dev: HTG    │
│ [Modifier]  │
│             │
│ ... (scroll)│
│             │
└─────────────┘
```

---

## 🎨 Couleurs et Icônes

| Élément | Couleur | Icône | Détail |
|---------|---------|-------|--------|
| Zelle | Violet | 💜 | Service principal |
| MonCash | Orange | 🟠 | Service populaire |
| NatCash | Vert | 🟢 | Service national |
| Cam Transfert | Noir | ⚫ | Service sécurisé |
| Western Union | Jaune | 🟡 | Service international |
| MoneyGram | Rouge | 🔴 | Service agile |
| Autre | Gris | ⚪ | Service générique |
| Numérique | Bleu | 💳 | Utilisable |
| Cash | Orange | 💵 | Réserve |
| Devise | Gris | 🌍 | Paramètre |
| Action | Bleu | 📝 | Modification |
| Valider | Vert | ✅ | Confirmation |
| Annuler | Gris | ❌ | Rejet |

---

## 🎯 Étapes Visuelles Complètes

### 1️⃣ Ouvrir Paramètres
```
Navigation → Paramètres
             ↓
         URL: /settings
             ↓
     Page chargée ✓
```

### 2️⃣ Remplir Configuration Initiale
```
Fonds + Disponibilités
        ↓
Valider équilibre (OK/NON)
        ↓
[Enregistrer] activé
```

### 3️⃣ Configurer Services
```
[Modifier] service 1 → Éditer → [Valider]
[Modifier] service 2 → Éditer → [Valider]
...
```

### 4️⃣ Vérifier Totaux
```
Lire: Total Numérique + Cash
Comparer avec Mobile Money Initial
       ↓
Doit être égal ✓
```

### 5️⃣ Utiliser dans Opérations
```
Saisie Comptable
       ↓
Sélectionner 517 + Service
       ↓
Système vérifie solde automatiquement
       ↓
Opération réussit ou échoue
```

---

**Dernière mise à jour:** 29 janvier 2026  
**Version:** 1.0  
