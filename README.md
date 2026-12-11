# Kanban Flow — MVP

Application Kanban collaborative pour la gestion opérationnelle des tâches d'équipes.
Ce dépôt contient le MVP fonctionnel décrit dans le cahier des charges : authentification,
projets, tableaux, colonnes configurables avec limite WIP, cartes en glisser-déposer,
commentaires, checklist, notifications, activité et reporting.

## Stack

| Couche    | Technologies                                                        |
| --------- | ------------------------------------------------------------------- |
| Front-end | React 18, TypeScript, Vite, Redux Toolkit, React Router, dnd-kit     |
| Back-end  | Node.js, TypeScript, Express, Zod, JWT, bcrypt, Prisma               |
| Données   | PostgreSQL 16 (Redis est provisionné pour les évolutions)           |
| Qualité   | Vitest, React Testing Library, TypeScript strict, audit npm, CI     |

## Démarrage rapide

Prérequis : Node.js >= 20, npm >= 10, Docker.

```bash
# 1. Base de données
docker compose up -d postgres

# 2. Dépendances
npm install

# 3. Configuration (un .env de développement est déjà présent)
cp .env.example apps/api/.env

# 4. Schéma + données de démonstration
npm run db:generate
npm run db:push
npm run db:seed

# 5. Lancer l'API et le front-end
npm run dev
```

- Front-end : http://localhost:5173
- API : http://localhost:4000/api
- Santé API : http://localhost:4000/api/health

### Comptes de démonstration

| Rôle    | Email                  | Mot de passe |
| ------- | ---------------------- | ------------ |
| Admin   | admin@kanban.local     | Admin123!    |
| Manager | manager@kanban.local   | Manager123!  |
| Membre  | member@kanban.local    | Member123!   |

## Scripts

| Commande             | Description                                      |
| -------------------- | ------------------------------------------------ |
| `npm run dev`        | API + front-end en mode développement            |
| `npm run build`      | Build TypeScript de l'API et bundle Vite         |
| `npm run typecheck`  | Vérification TypeScript des deux applications    |
| `npm test`           | Tests unitaires API (Vitest) + composants (RTL)  |
| `npm run db:generate`| Génère le client Prisma                          |
| `npm run db:push`    | Synchronise le schéma avec PostgreSQL            |
| `npm run db:seed`    | Insère les données de démonstration              |
| `npm run db:studio`  | Ouvre Prisma Studio                              |

## Structure

```
apps/
  api/
    prisma/          schema.prisma + seed.ts
    src/
      routes/        auth, users, projects, boards, cards, notifications
      services/      accès/permissions, activité, notifications, règles
      middleware/    authentification JWT, erreurs
      utils/         helpers (async handler, règles WIP)
      tests/         tests unitaires
  web/
    src/
      api/           client HTTP typé
      components/    shell, modales, toasts, cartes, icônes
      pages/         auth, projets, tableau, rapport, notifications
      store/         Redux Toolkit (session)
      i18n.tsx       internationalisation FR/EN
docs/
  ARCHITECTURE.md    architecture, modèle de données, autorisations
  API.md             référence des endpoints REST
  BACKLOG.md         45 user stories priorisées
  TEST_PLAN.md       stratégie et plan de recette
```

## Fonctionnalités du MVP

- **Authentification** : inscription, connexion, JWT, hash bcrypt, limitation du débit,
  premier compte administrateur, réinitialisation via changement de mot de passe authentifié.
- **Projets** : création, visibilité privée/publique, membres et rôles, archivage logique,
  suppression par le propriétaire, tableau principal créé automatiquement.
- **Tableaux** : colonnes configurables, limite WIP, colonne de fin, ajout/édition/suppression.
- **Cartes** : création rapide, édition complète (titre, description, priorité, échéance,
  responsable, étiquettes), checklist, commentaires, pièces jointes non incluses dans ce MVP.
- **Flux** : glisser-déposer accessible clavier/souris, réordonnancement, blocage WIP (HTTP 409),
  horodatage automatique des cartes terminées.
- **Collaboration** : notifications in-app (assignation, commentaire, carte terminée),
  journal d'activité par tableau, carte et projet.
- **Reporting** : taux de complétion, retards, charge par membre, répartition par colonne et
  priorité, délai moyen approximatif, export CSV non inclus dans ce MVP.
- **UX** : responsive, thème clair, FR/EN, états vides/chargement/erreur, toasts, modales accessibles.

## Configuration

Variables de l'API (`apps/api/.env`) :

```env
DATABASE_URL="postgresql://kanban:kanban@localhost:5432/kanban?schema=public"
JWT_SECRET="change-me-with-a-long-random-string"
JWT_EXPIRES_IN="7d"
PORT=4000
CLIENT_ORIGIN="http://localhost:5173"
```

Le front-end utilise `/api` par défaut (proxy Vite en développement). Pour une API distante,
définir `VITE_API_URL`.

## Sécurité

- Mots de passe : bcrypt (12 rounds), longueur 8–72 caractères.
- JWT signé HMAC, expiration configurable, en-tête `Authorization: Bearer`.
- Rate limiting sur l'authentification, en-têtes `helmet`, CORS restreint à `CLIENT_ORIGIN`.
- Autorisations vérifiées côté serveur pour chaque projet, tableau et carte.
- Requêtes validées par Zod, erreurs normalisées sans fuite de stack en production.
- `npm audit` : 0 vulnérabilité connue au moment de la livraison.

Avant mise en production : définir un `JWT_SECRET` fort via un vault, activer TLS,
restreindre PostgreSQL au réseau privé, ajouter MFA/SSO, sauvegardes WAL et supervision.

## Limites connues / suites (roadmap)

Le MVP couvre le cœur Kanban. Restent à industrialiser : OAuth2/SSO SAML, MFA, rotation de
refresh tokens, WebSocket temps réel, webhooks, connecteurs (Slack/Teams/Calendar/LDAP),
exports CSV/PDF, pièces jointes S3, PWA/mobile, multi-tenant, tests E2E Cypress et charge JMeter.
Le détail est proposé dans `docs/BACKLOG.md` et `docs/TEST_PLAN.md`.
