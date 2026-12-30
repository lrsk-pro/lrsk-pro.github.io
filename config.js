/* LRSK : réglages de l'application. Tout est vide = rien n'est actif.
   Ce fichier est public : aucune clé privée, aucun code d'accès ici. */
self.LRSK_CFG = {
  ESPACE_URL: '',     // adresse du service clients (connexion, commandes). Vide = onglet Connexion et envoi direct masqués.
  API_URL: '',        // adresse du script Google (commandes, abonnements, messages). Vide = inactif.
  VAPID_PUBLIC: '',   // clé PUBLIQUE des notifications. Vide = aucune demande d'autorisation.
  WALLET_URL: ''      // adresse du service Google Wallet. Vide = bouton masqué.
};
