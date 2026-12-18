# Relais de la vigilance Météo-France (PF-23)

Ce petit relais garde la clé de Météo-France hors du dépôt et du téléphone, lit la carte de vigilance en cours et la sert à SPUMY sous une forme courte (vent violent et vagues-submersion, par département côtier : 22, 29, 35, 50, 56). Tant qu'il n'est pas déployé, l'application affiche « Vigilance non lue : consulte vigilance.meteofrance.fr », jamais « aucune vigilance ».

Code : `worker.mjs` (relais) et `src/core/meteo/vigilance.js` (forme courte, lecture dans l'application). Essais : `tests/services-v3.mjs` (« PF-23 »).

## Ce que Félix a à faire (une fois, environ 15 minutes)

1. **Clé Météo-France** : créer un compte gratuit sur <https://portail-api.meteofrance.fr>, souscrire à l'API « Données Publiques Vigilance » (gratuite), puis générer une clé d'API (« API Key »). Ne jamais la coller dans le dépôt, un ticket ou un message.
2. **Compte Cloudflare** gratuit sur <https://dash.cloudflare.com/sign-up> (offre Workers gratuite : 100 000 appels par jour, très au-delà du besoin).
3. Sur un ordinateur, dans le dépôt :

   ```sh
   npx wrangler login
   npx wrangler deploy scripts/relais-vigilance/worker.mjs --name spumy-vigilance --compatibility-date 2026-12-01
   npx wrangler secret put MF_API_KEY --name spumy-vigilance   # coller la clé quand elle est demandée
   ```

4. Ouvrir l'adresse donnée par `wrangler deploy` (du type `https://spumy-vigilance.<compte>.workers.dev/vigilance`) : la réponse doit commencer par `{"source":"Météo-France"`.
5. Donner cette adresse à Claude : elle sera écrite dans `RELAIS` (`src/core/meteo/vigilance.js`) et ajoutée à la politique de sécurité de la page (`connect-src`, `scripts/build-bord-v3.mjs`), puis contrôlée par les tests.

## Garanties

- Clé : secret du relais seulement (`MF_API_KEY`) ; aucune clé dans le dépôt (contrôlé par `tests/secrets.mjs`).
- Vie privée : l'application appelle le relais sans aucun paramètre ; ni position, ni identifiant (PRV-03).
- Origine permise : `https://felixmuzellec.github.io` seulement ; toute autre méthode ou adresse est refusée.
- Sécurité : une réponse de Météo-France illisible donne une erreur, jamais « vert » ; l'application affiche alors « non lue » et la sécurité ne baisse jamais. Orange ou rouge → « Non recommandé » ; jaune → « À vérifier » (D6-20 (a), T-SEC-02).
- Format de Météo-France lu (identifiants de phénomènes 1 et 9, bande côtière « 2910 ») : **INFÉRÉ** d'après la documentation publique de l'API ; à confirmer sur la première vraie réponse (étape 4) avant d'écrire l'adresse dans l'application.
