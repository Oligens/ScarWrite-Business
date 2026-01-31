export const MATRICE_COMPTABLE: Record<string, { label: string; keywords: string[]; type: 'DEPENSE' | 'INVESTISSEMENT' | 'APPORT' | 'PRÉLÈVEMENT' }> = {
  // --- CHARGES (6xx) ---
  "601": {
    label: "Achats de Marchandises (Stock)",
    keywords: ["achat stock", "réapprovisionnement", "grossiste", "fournisseur", "palette", "inventaire", "matière première", "colis", "container", "importation"],
    type: "DEPENSE"
  },
  "606": {
    label: "Fournitures & Consommables",
    keywords: [
      "papeterie", "encre", "papier", "stylo", "classeur", "agrafeuse", "enveloppe", "timbre", "café", "eau", "nettoyage", "souris", "clavier", "usb", "piles", "agenda", "scotch",
      "balai", "serpillère", "détergent", "savon", "papier toilette", "gobelet", "sucre", "thé", "ampoule", "vis", "clou", "marteau", "rallonge", "multiprise", "toner", "cartouche",
      "ruban", "colle", "ciseaux", "calculatrice", "lampe", "ventilateur", "tapis", "déco", "peinture", "pinceau", "poubelle"
    ],
    type: "DEPENSE"
  },
  "61": {
    label: "Transports & Énergie",
    keywords: ["essence", "gasoil", "diesel", "fuel", "carburant", "generator", "électricité", "edh", "batterie", "inverseur", "taxi", "livraison", "transport", "péage", "avion", "train", "hôtel"],
    type: "DEPENSE"
  },
  "621": {
    label: "Marketing & Communication",
    keywords: [
      "publicité", "facebook ads", "google ads", "instagram", "tiktok", "influenceur", "flyer", "affiche", "carte de visite", "logo", "site web", "hébergement", "domaine",
      "référencement", "seo", "emailing", "newsletter", "sponsoring", "événement", "salon", "stand", "goodies", "autocollant", "enseigne"
    ],
    type: "DEPENSE"
  },
  "622": {
    label: "Honoraires & Services Pro",
    keywords: ["avocat", "notaire", "expert-comptable", "juriste", "consultant", "audit", "huissier", "traducteur", "architecte", "agent", "commission", "courtier"],
    type: "DEPENSE"
  },
  "623": {
    label: "Services Extérieurs & Loyer",
    keywords: [
      "loyer", "charges locatives", "bail", "coworking", "assurance", "rc pro", "gardiennage", "alarme", "sécurité", "maintenance", "réparation", "climatisation",
      "logiciel", "saas", "adobe", "microsoft", "office 365", "zoom", "slack", "canva", "antivirus", "dropbox", "cloud", "téléphone", "internet", "fibre", "wifi", "abonnement"
    ],
    type: "DEPENSE"
  },
  "64": {
    label: "Charges de Personnel",
    keywords: [
      "salaire", "paie", "rémunération", "prime", "bonus", "cotisation", "retraite", "mutuelle", "stagiaire", "apprenti", "13ème", "indemnité", "congés", "cnss", "ona"
    ],
    type: "DEPENSE"
  },

  // --- INVESTISSEMENTS (2xx) ---
  "21": {
    label: "Matériel & Immobilisations",
    keywords: [
      "ordinateur", "laptop", "macbook", "pc", "serveur", "écran", "imprimante", "scanner", "photocopieur", "téléphone fixe", "iphone", "tablette", "ipad", "climatiseur",
      "bureau", "chaise", "fauteuil", "table", "armoire", "étagère", "comptoir", "vitrine", "véhicule", "voiture", "camion", "moto", "scooter", "remorque", "outillage",
      "machine", "four", "frigo", "congélateur", "caisse enregistreuse", "caméra", "dvr", "onduleur", "panneau solaire", "construction", "rénovation", "terrain"
    ],
    type: "INVESTISSEMENT"
  },

  // --- APPORTS (101) ---
  "101": {
    label: "Apport de Capital",
    keywords: ["capital", "apport", "injection", "virement personnel", "dépôt cash", "fonds propres", "investissement personnel"],
    type: "APPORT"
  },

  // --- PRÉLÈVEMENTS (108) ---
  "108": {
    label: "Retrait Personnel",
    keywords: ["retrait", "prélèvement", "argent perso", "dépense personnelle", "école", "loyer maison", "supermarché perso", "voyage privé", "retrait patron"],
    type: "PRÉLÈVEMENT"
  }
};

export default MATRICE_COMPTABLE;
