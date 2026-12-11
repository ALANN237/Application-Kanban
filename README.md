# Kanban Flow

[![CI](https://github.com/ALANN237/Application-Kanban/actions/workflows/ci.yml/badge.svg)](https://github.com/ALANN237/Application-Kanban/actions/workflows/ci.yml)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contribution)

Application Kanban collaborative pour la gestion opérationnelle des tâches d'équipes.
Ce dépôt contient le MVP fonctionnel décrit dans le cahier des charges : authentification,
projets, tableaux, colonnes configurables avec limite WIP, cartes en glisser-déposer,
commentaires, checklist, notifications, activité et reporting.

## Sommaire

- [Aperçu](#aperçu)
- [Fonctionnalités](#fonctionnalités-du-mvp)
- [Stack](#stack)
- [Démarrage rapide](#démarrage-rapide)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [API](#api)
- [Qualité et CI](#qualité-et-ci)
- [Sécurité](#sécurité)
- [Configuration](#configuration)
- [Contribution](#contribution)
- [Roadmap](#limites-connues--roadmap)
- [Licence](#licence)

## Aperçu

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="Démonstration de Kanban Flow" width="900">
</p>

| Connexion | Projets |
| :---: | :---: |
| <img src="docs/screenshots/01-connexion.png" alt="Écran de connexion" width="430"> | <img src="docs/screenshots/02-projets.png" alt="Liste des projets" width="430"> |
| **Tableau Kanban** | **Détail d'une carte** |
| <img src="docs/screenshots/03-tableau.png" alt="Tableau Kanban avec glisser-déposer" width="430"> | <img src="docs/screenshots/04-carte.png" alt="Détail d'une carte, checklist et commentaires" width="430"> |

<p align="center">
  <img src="docs/screenshots/05-rapport.png" alt="Rapport de projet" width="900">
</p>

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
# 1. Récupérer le projet
git clone https://github.com/ALANN237/Application-Kanban.git
cd Application-Kanban

# 2. Base de données
docker compose up -d postgres

# 3. Dépendances
npm install

# 4. Configuration (un .env de développement est déjà présent)
cp .env.example apps/api/.env
# PowerShell : Copy-Item .env.example apps/api/.env

# 5. Schéma + données de démonstration
npm run db:generate
npm run db:push
npm run db:seed

# 6. Lancer l'API et le front-end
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

| Commande              | Description                                      |
| --------------------- | ------------------------------------------------ |
| `npm run dev`         | API + front-end en mode développement            |
| `npm run build`       | Build TypeScript de l'API et bundle Vite         |
| `npm run typecheck`   | Vérification TypeScript des deux applications    |
| `npm test`            | Tests unitaires API (Vitest) + composants (RTL)  |
| `npm run db:generate` | Génère le client Prisma                          |
| `npm run db:push`     | Synchronise le schéma avec PostgreSQL            |
| `npm run db:seed`     | Insère les données de démonstration              |
| `npm run db:studio`   | Ouvre Prisma Studio                              |

## Architecture

```mermaid
flowchart LR
  Browser["Navigateur<br/>React + Redux + dnd-kit"] -->|REST /api| API["API Express<br/>Zod + JWT"]
  API --> DB[("PostgreSQL 16")]
  API --> Cache[("Redis<br/>optionnel")]
  API --> Activity["Journal d'activité"]
  API --> Notifications["Notifications"]
```

```
apps/
  api/
    prisma/          schema.prisma + seed.ts
    src/
      routes/        auth, users, projects, boards, cards, notifications
      services/      accès/permissions, activité, notifications, règles
      middleware/    authentification JWT, erreurs
      utils/         helpers (async handler, règles WIP, normalisation des tags)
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
  BACKLOG.md         80 user stories priorisées
  TEST_PLAN.md       stratégie et plan de recette
  screenshots/       captures et démo utilisées dans ce README
```

## API

Toutes les routes sont préfixées par `/api`. Les endpoints principaux :

| Méthode | Endpoint                          | Description                                  |
| ------- | --------------------------------- | -------------------------------------------- |
| POST    | `/auth/login`                     | Connexion et obtention du JWT                |
| GET     | `/auth/me`                        | Profil de l'utilisateur courant              |
| GET     | `/projects`                       | Projets accessibles (`?includeArchived=true`)|
| POST    | `/projects`                       | Création d'un projet + tableau principal     |
| PATCH   | `/projects/:id`                   | Nom, description, visibilité, archivage      |
| GET     | `/projects/:id/report`            | Indicateurs analytiques du projet            |
| GET     | `/boards/:id`                     | Colonnes, cartes, projet et membres          |
| POST    | `/boards/:boardId/cards`          | Création d'une carte                         |
| POST    | `/cards/:id/move`                 | Déplacement et réordonnancement              |
| GET     | `/notifications`                  | Notifications de l'utilisateur               |

La référence complète (payloads, réponses, codes d'erreur) est disponible dans
[`docs/API.md`](docs/API.md).

## Qualité et CI

```bash
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

Le workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) s'exécute sur chaque
push et pull request vers `main`. Il démarre un PostgreSQL 16 éphémère, génère le client
Prisma, synchronise le schéma, puis lance le typecheck, les tests, le build et l'audit des
dépendances de production. Le badge en haut du README reflète le dernier résultat.

## Sécurité

- Mots de passe : bcrypt (12 rounds), longueur 8–72 caractères.
- JWT signé HMAC, expiration configurable, en-tête `Authorization: Bearer`.
- Rate limiting sur l'authentification, en-têtes `helmet`, CORS restreint à `CLIENT_ORIGIN`.
- Autorisations vérifiées côté serveur pour chaque projet, tableau et carte.
- Requêtes validées par Zod, erreurs normalisées sans fuite de stack en production.
- `npm audit` : 0 vulnérabilité connue au moment de la livraison.

Avant mise en production : définir un `JWT_SECRET` fort via un vault, activer TLS,
restreindre PostgreSQL au réseau privé, ajouter MFA/SSO, sauvegardes WAL et supervision.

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

## Contribution

Les contributions sont bienvenues.

1. Forkez le dépôt et créez une branche depuis `main` :
   `feat/nom-court`, `fix/nom-court` ou `docs/nom-court`.
2. Installez les dépendances et la base de données avec les étapes du
   [démarrage rapide](#démarrage-rapide).
3. Développez en conservant le TypeScript strict et les conventions existantes.
4. Vérifiez localement avant de pousser :

   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

5. Ouvrez une pull request claire : contexte, changements, captures d'écran pour l'UI,
   et étapes de vérification.

Conventions :

- Commits au format [Conventional Commits](https://www.conventionalcommits.org/) :
  `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
- Une pull request = un sujet, avec une description et des tests si la logique change.
- Ne jamais committer `.env`, des secrets, `node_modules` ou `dist`.
- Les règles métier (WIP, permissions, transitions) doivent être couvertes par des tests.

## Limites connues / roadmap

Le MVP couvre le cœur Kanban. Restent à industrialiser : OAuth2/SSO SAML, MFA, rotation de
refresh tokens, WebSocket temps réel, webhooks, connecteurs (Slack/Teams/Calendar/LDAP),
exports CSV/PDF, pièces jointes S3, PWA/mobile, multi-tenant, tests E2E Cypress et charge JMeter.
Le détail est proposé dans [`docs/BACKLOG.md`](docs/BACKLOG.md) et
[`docs/TEST_PLAN.md`](docs/TEST_PLAN.md).

## Licence

Distribué sous licence MIT. Voir [`LICENSE`](LICENSE).
