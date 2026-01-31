export const SCENARIOS_PCG_2026 = [
  {
    id: 'IR4-MAT-INFO',
    description: "Acquisition d'équipements informatiques et matériels indissociables",
    pattern: ['ordinateur', 'laptop', 'macbook', 'pc', 'serveur', 'poste de travail', 'écran', 'imprimante'],
    action: {
      debit: '2183', // Matériel de bureau et informatique
      credit: '404', // Fournisseurs d'immobilisations
      amortissement: 'Lineaire',
      duree_standard_ans: 3
    },
    recommendation: "Conforme IR4 : si le matériel est destiné à être utilisé plus d'un an, immobiliser en 2183 et amortir sur la durée standard.",
    seuil: 500,
  },
  {
    id: 'IR4-SOFT-LIC',
    description: 'Achat de licences logicielles (durée de vie > 1 an)',
    pattern: ['licence', 'logiciel', 'software', 'erp', 'crm'],
    action: {
      debit: '205', // Logiciels
      credit: '404',
      amortissement: 'Lineaire',
      duree_standard_ans: 3
    },
    recommendation: "Les licences perpétuelles ou acquises pour plusieurs exercices doivent être immobilisées (compte 205).",
    seuil: 500,
  },
  {
    id: 'IR4-SOFT-SAAS',
    description: 'Abonnements SaaS / cloud (charges)',
    pattern: ['saas', 'abonnement', 'cloud', 'hébergement', 'subscription'],
    action: {
      debit: '615', // Services extérieurs (exemple)
      credit: '401',
      amortissement: null
    },
    recommendation: "Les abonnements SaaS sont en règle générale des charges (dépenses) sauf si le contrat transfère la propriété économique.",
    seuil: null
  },
  {
    id: 'IR4-LOYER',
    description: 'Loyers et charges locatives',
    pattern: ['loyer', 'bail', 'charges locatives', 'entrepôt', 'local'],
    action: {
      debit: '613',
      credit: '401'
    },
    recommendation: "Les loyers sont des charges d'exploitation et doivent être comptabilisés en compte 613 (ou compte adapté du PCG 2026).",
    seuil: null
  },
  {
    id: 'IR4-PERSONNEL',
    description: 'Salaires, charges sociales et avantages',
    pattern: ['salaire', 'paie', 'cotisation', 'mutuelle', 'prévoyance', '13ème'],
    action: {
      debit: '64',
      credit: '421'
    },
    recommendation: "Les rémunérations et charges sociales sont des charges de personnel (classe 6).",
    seuil: null
  },
  {
    id: 'IR4-MARKETING',
    description: 'Dépenses publicitaires et marketing',
    pattern: ['publicité', 'ads', 'facebook ads', 'google ads', 'flyer', 'affiche', 'influenceur'],
    action: {
      debit: '623',
      credit: '401'
    },
    recommendation: "Les dépenses marketing sont des charges d'exploitation (compte 623 ou équivalent).",
    seuil: null
  }
  ,
  {
    id: 'IR4-VEHICULE',
    description: 'Achat de véhicule utilitaire',
    pattern: ['véhicule', 'voiture', 'camion', 'utilitaire', 'remorque'],
    action: {
      debit: '2184',
      credit: '404',
      amortissement: 'Lineaire',
      duree_standard_ans: 5
    },
    recommendation: 'Les véhicules sont immobilisés et amortis sur leur durée usuelle (souvent 5 ans).',
    seuil: 1000
  },
  {
    id: 'IR4-REPARATION',
    description: 'Réparations et entretien (charges)',
    pattern: ['réparation', 'entretien', 'maintenance', 'pièce', 'dépannage'],
    action: {
      debit: '615',
      credit: '401'
    },
    recommendation: 'Les réparations courantes sont des charges et ne doivent pas être capitalisées sauf si elles améliorent significativement l’actif.',
    seuil: null
  },
  {
    id: 'IR4-FORMATION',
    description: 'Frais de formation du personnel',
    pattern: ['formation', 'séminaire', 'atelier', 'cours', 'training'],
    action: {
      debit: '648',
      credit: '401'
    },
    recommendation: 'Les frais de formation sont des charges d’exploitation (classe 6).',
    seuil: null
  },
  {
    id: 'IR4-BANQUE-FRAIS',
    description: 'Frais bancaires et commissions',
    pattern: ['frais banque', 'commission', 'virement', 'frais bancaire', 'agence'],
    action: {
      debit: '627',
      credit: '512'
    },
    recommendation: 'Les frais bancaires sont comptabilisés en charges financières (compte 627).',
    seuil: null
  },
  {
    id: 'IR4-STOCKS',
    description: 'Acquisition de stocks et matieres premieres',
    pattern: ['stock', 'marchandise', 'matiere', 'fourniture', 'achat marchandise'],
    action: {
      debit: '3',
      credit: '401'
    },
    recommendation: 'Les stocks sont valorises en compte 3 selon la methode FIFO ou CMP.',
    seuil: null
  },
  {
    id: 'IR4-ELECTRICITE-EAU',
    description: 'Fournitures d energie (electricite, gaz, eau)',
    pattern: ['electricite', 'facture edf', 'gaz', 'eau', 'energie'],
    action: {
      debit: '606',
      credit: '401'
    },
    recommendation: 'Les fournitures d energie sont des charges d exploitation (compte 606 ou 605).',
    seuil: null
  },
  {
    id: 'IR4-TRANSPORT',
    description: 'Frais de transport et port',
    pattern: ['transport', 'livraison', 'port', 'fret', 'expedition', 'logistique'],
    action: {
      debit: '625',
      credit: '401'
    },
    recommendation: 'Les frais de transport sont comptabilises en compte 625 (ou 624 selon contexte).',
    seuil: null
  },
  {
    id: 'IR4-ASSURANCE',
    description: 'Primes d assurance',
    pattern: ['assurance', 'prime', 'sinistre', 'couverture', 'responsabilite'],
    action: {
      debit: '616',
      credit: '401'
    },
    recommendation: 'Les primes d assurance sont des charges d exploitation (compte 616).',
    seuil: null
  },
  {
    id: 'IR4-HONORAIRES',
    description: 'Honoraires professionnels (avocats, experts, consultants)',
    pattern: ['honoraires', 'avocat', 'expert-comptable', 'consultant', 'conseil'],
    action: {
      debit: '622',
      credit: '401'
    },
    recommendation: 'Les honoraires professionnels sont des charges de prestations de services (compte 622).',
    seuil: null
  },
  {
    id: 'IR4-PUBLICATION',
    description: 'Frais de publication et communications',
    pattern: ['publication', 'site web', 'domain', 'registrar', 'email'],
    action: {
      debit: '623',
      credit: '401'
    },
    recommendation: 'Les frais de publication et communication sont des charges de communication (compte 623).',
    seuil: null
  },
  {
    id: 'IR4-RECHERCHE-DEV',
    description: 'Frais de recherche et developpement',
    pattern: ['recherche', 'developpement', 'r&d', 'prototype', 'innovation'],
    action: {
      debit: '207',
      credit: '404',
      amortissement: 'Lineaire',
      duree_standard_ans: 5
    },
    recommendation: 'Les depenses de R&D peuvent etre immobilisees (compte 207) ou exposees en charges selon les normes IFRS.',
    seuil: 5000
  },
  {
    id: 'IR4-DEPRECIATION',
    description: 'Dotations aux amortissements',
    pattern: ['amortissement', 'depreciation', 'dotation', 'impairment'],
    action: {
      debit: '681',
      credit: '281'
    },
    recommendation: 'Les dotations aux amortissements sont enregistrees en compte 681 avec contrepartie en compte 281.',
    seuil: null
  },
  {
    id: 'IR4-FRAIS-INSTALLATION',
    description: 'Frais d installation et de mise en place',
    pattern: ['installation', 'mise en place', 'setup', 'integration', 'deploiement'],
    action: {
      debit: '2181',
      credit: '404',
      amortissement: 'Lineaire',
      duree_standard_ans: 5
    },
    recommendation: 'Les frais d installation associes a l acquisition d actifs immobilises doivent etre capitalises (compte 2181).',
    seuil: 1000
  }
];

export default SCENARIOS_PCG_2026;
