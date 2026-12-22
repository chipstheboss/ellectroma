import type { InfoContent } from './types'

export const fr: InfoContent = {
  contact: {
    intro: 'Indiquez votre numéro de commande si vous en avez un, pour une réponse plus rapide.',
    sections: [
      { title: 'Horaires de réponse', text: ['[TO FILL]'] },
      { title: 'Adresse de la boutique', text: ['[TO FILL]'] },
    ],
  },
  delivery: {
    intro: 'Nous livrons dans les villes indiquées sur cette page. Les frais s’affichent dans le formulaire avant de confirmer.',
    sections: [
      { title: 'Délai de livraison', text: ['[TO FILL]'] },
      { title: 'Confirmation', text: ['Nous vous appelons au numéro indiqué avant d’envoyer la commande.', 'Nombre d’appels avant annulation : [TO FILL]'] },
      { title: 'Paiement', text: ['Vous payez en espèces, à la réception, le montant affiché sur votre commande.'] },
      { title: 'Ouvrir le colis avant de payer', text: ['[TO FILL]'] },
    ],
  },
  returns: {
    intro: 'Cette page explique comment retourner un produit ou signaler un problème.',
    sections: [
      { title: 'Délai de retour', text: ['[TO FILL]'] },
      { title: 'État accepté du produit', text: ['[TO FILL]'] },
      { title: 'Frais de retour', text: ['[TO FILL]'] },
      { title: 'Délai et mode de remboursement', text: ['[TO FILL]'] },
      { title: 'Produit défectueux ou différent', text: ['Contactez-nous avec le numéro de commande et une photo du problème.', 'Solution proposée : [TO FILL]'] },
      { title: 'Garantie', text: ['La durée est indiquée sur la page de chaque produit.', 'Ce que couvre la garantie : [TO FILL]'] },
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
      { title: 'Stockage sur votre appareil', text: ['Votre navigateur garde le contenu du panier et, jusqu’à la fermeture de l’onglet, le résumé de la dernière commande. Ce résumé ne contient ni nom, ni téléphone, ni adresse.'] },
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
