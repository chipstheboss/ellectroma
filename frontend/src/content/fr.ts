import type { InfoContent } from './types'

export const fr: InfoContent = {
  contact: {
    intro: 'Indiquez votre numéro de commande si vous en avez un, pour une réponse plus rapide.',
    sections: [
      { title: 'Horaires de réponse', text: ['24h/24, 7j/7'] },
      { title: 'Adresse de la boutique', text: ['Boulevard Tah, Aïn Chock, Casablanca'] },
    ],
  },
  delivery: {
    intro: 'Nous livrons dans les villes indiquées sur cette page. Les frais s’affichent dans le formulaire avant de confirmer.',
    sections: [
      { title: 'Délai de livraison', text: ['48 heures'] },
      { title: 'Confirmation', text: ['Nous vous appelons au numéro indiqué avant d’envoyer la commande.', 'Nombre d’appels avant annulation : [TO FILL]'] },
      { title: 'Paiement', text: ['Vous payez en espèces, à la réception, le montant affiché sur votre commande.'] },
      { title: 'Ouvrir le colis avant de payer', text: ['[TO FILL]'] },
    ],
  },
  returns: {
    intro: 'Cette page explique comment retourner un produit ou signaler un problème.',
    sections: [
      { title: 'Délai de retour', text: ['Dans les 7 jours suivant la réception'] },
      { title: 'État accepté du produit', text: ['Le produit doit être complet et sans dommage, avec sa boîte et tous ses accessoires. Vous pouvez l’ouvrir pour l’essayer.'] },
      { title: 'Frais de retour', text: ['Ils sont à votre charge si vous changez d’avis. Nous les payons si le produit est défectueux ou différent de votre commande.'] },
      { title: 'Délai et mode de remboursement', text: ['Par virement bancaire, dans les 7 jours suivant la réception du produit retourné.'] },
      { title: 'Produit défectueux ou différent', text: ['Contactez-nous avec le numéro de commande et une photo du problème.', 'Nous échangeons le produit gratuitement. S’il n’est plus disponible, nous vous remboursons.'] },
      { title: 'Garantie', text: ['La durée est indiquée sur la page de chaque produit.', 'Elle couvre les pannes et les défauts de fabrication. Elle ne couvre pas la casse, les dégâts causés par l’eau ni une mauvaise utilisation.'] },
    ],
  },
  privacy: {
    intro: 'Nous demandons ce qui sert à traiter votre commande, et ne mesurons nos publicités qu’avec votre accord.',
    sections: [
      { title: 'Responsable des données', text: ['[TO FILL]'] },
      { title: 'Données demandées', text: ['Pour une commande : nom, téléphone, ville, adresse et articles choisis.', 'Pour un avis : le nom que vous choisissez, la note et le commentaire.', 'Aucune donnée bancaire n’est demandée.'] },
      { title: 'Utilisation', text: ['Confirmer et livrer votre commande, et répondre à vos questions.'] },
      { title: 'Destinataires', text: ['Transporteur : [TO FILL]', 'Hébergement et base de données : [TO FILL]'] },
      { title: 'Durée de conservation', text: ['[TO FILL]'] },
      { title: 'Stockage sur votre appareil', text: ['Votre navigateur garde le contenu du panier et, jusqu’à la fermeture de l’onglet, le résumé de la dernière commande. Ce résumé ne contient ni nom, ni téléphone, ni adresse.', 'Si vous choisissez le mode sombre ou clair, il garde aussi ce choix.'] },
      { title: 'Mesure publicitaire', text: ['Elle ne commence que si vous l’acceptez. Meta et TikTok reçoivent alors l’adresse des pages visitées, les produits, le montant et le numéro de commande, et déposent des cookies sur votre appareil.', 'Nous ne leur envoyons ni nom, ni téléphone, ni ville, ni adresse. Vous pouvez changer d’avis sur cette page.'] },
      { title: 'Vos droits', text: ['Pour consulter, corriger ou supprimer vos données : [TO FILL]', 'Numéro de déclaration auprès de la Commission nationale de contrôle de la protection des données à caractère personnel : [TO FILL]'] },
    ],
  },
  terms: {
    intro: 'Ces conditions s’appliquent aux commandes passées sur ce site.',
    sections: [
      { title: 'Vendeur', text: ['Raison sociale : [TO FILL]', 'Adresse : [TO FILL]', 'Registre de commerce : [TO FILL]', 'Identifiant commun de l’entreprise : [TO FILL]'] },
      { title: 'Produits', text: ['Nous vendons de l’électronique sans marque. Une illustration peut remplacer la photo tant que celle-ci n’est pas disponible.'] },
      { title: 'Prix', text: ['Les prix sont en dirhams marocains. Les frais de livraison dépendent de la ville et s’affichent avant de confirmer.', 'Taxes : [TO FILL]'] },
      { title: 'Commande', text: ['La commande est enregistrée quand son numéro s’affiche. Nous vous appelons ensuite pour la confirmer.'] },
      { title: 'Paiement', text: ['En espèces, à la livraison.'] },
      { title: 'Annulation et retours', text: ['Les conditions figurent sur la page Retours.', 'Annulation avant l’envoi : [TO FILL]'] },
      { title: 'Litiges', text: ['Droit applicable et juridiction compétente : [TO FILL]'] },
    ],
  },
}
