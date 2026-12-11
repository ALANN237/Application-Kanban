# Architecture — Kanban Flow MVP

## 1. Vue d'ensemble

```
┌────────────────────────────┐        HTTPS / JSON         ┌──────────────────────────┐
│  Navigateur (React SPA)    │ ──────────────────────────> │  API Node.js / Express   │
│  Redux Toolkit, dnd-kit    │ <────────────────────────── │  JWT, Zod, Prisma        │
└────────────────────────────┘                             └────────────┬─────────────┘
                                                                         │ SQL
                                                              ┌──────────▼──────────┐
                                                              │  PostgreSQL 16      │
                                                              └─────────────────────┘
```

Découpage logique :

- **SPA React** : rendu, état de session (Redux), appels HTTP typés, glisser-déposer,
  internationalisation FR/EN.
- **API REST** : validation, authentification, autorisation, règles métier (WIP, transitions),
  journal d'activité et notifications.
- **PostgreSQL** : source de vérité relationnelle, contraintes d'unicité et index.

Redis est provisionné dans `docker-compose.yml` pour les évolutions (cache, sessions,
file de notifications), mais n'est pas requis par le MVP.

## 2. Organisation du code

### API (`apps/api/src`)

| Élément                    | Rôle                                                              |
| -------------------------- | ----------------------------------------------------------------- |
| `app.ts` / `server.ts`     | assemblage Express, middlewares, démarrage, arrêt gracieux         |
| `routes/auth.ts`           | inscription, connexion, profil, changement de mot de passe        |
| `routes/users.ts`          | annuaire des utilisateurs, mise à jour du profil                  |
| `routes/projects.ts`       | projets, membres, activité projet, rapport                        |
| `routes/boards.ts`         | tableaux, colonnes, activité tableau                              |
| `routes/cards.ts`          | cartes, déplacement, commentaires, checklist, activité carte      |
| `routes/notifications.ts`  | notifications in-app                                              |
| `services/access.ts`       | résolution des droits projet/tableau/carte                        |
| `services/activity.ts`     | journalisation d'activité                                         |
| `services/notifications.ts`| création de notifications                                         |
| `services/defaults.ts`     | colonnes par défaut des nouveaux tableaux                         |
| `utils/boardRules.ts`      | règles pures WIP et positionnement                                |
| `middleware/auth.ts`       | authentification JWT                                              |
| `middleware/error.ts`      | normalisation des erreurs (ApiError, Zod, Prisma)                 |

### Web (`apps/web/src`)

| Élément                  | Rôle                                                          |
| ------------------------ | ------------------------------------------------------------- |
| `pages/AuthPage.tsx`     | connexion / inscription                                       |
| `pages/ProjectsPage.tsx` | liste, recherche et création de projets                       |
| `pages/BoardPage.tsx`    | tableau Kanban, colonnes, DnD, ajout rapide                   |
| `pages/ReportPage.tsx`   | tableau de bord analytique du projet                          |
| `pages/NotificationsPage.tsx` | centre de notifications                                  |
| `components/CardDetailModal.tsx` | édition carte, commentaires, checklist, activité      |
| `components/AppShell.tsx`| navigation, langue, badge de notifications                    |
| `store/`                 | Redux Toolkit : session, initialisation, login/logout         |
| `api/client.ts`          | client fetch typé, gestion du token et des erreurs            |
| `i18n.tsx`               | dictionnaires FR/EN et hook `useI18n`                         |

## 3. Modèle de données

```
User 1 ─── N Project (owner)
User N ─── N Project (ProjectMember, role)
Project 1 ─── N Board 1 ─── N Column 1 ─── N Card
Card 1 ─── N Comment
Card 1 ─── N ChecklistItem
Card N ─── 1 User (assignee, nullable)
Card N ─── 1 User (creator)
ActivityLog N ─── 1 User (actor), 0..1 Project/Board/Card
Notification N ─── 1 User
```

Contraintes principales :

- `User.email` unique.
- `ProjectMember(projectId, userId)` unique.
- `Column(boardId, position)` unique.
- Index sur `Card(columnId, position)`, `Card(assigneeId)`,
  `ActivityLog(projectId|boardId|cardId, createdAt)` et `Notification(userId, read)`.
- Suppressions en cascade pour les entités enfants ; `Card.assigneeId` passe à `NULL`.

Champs notables :

- `Column.wipLimit` : limite optionnelle, appliquée à la création et au déplacement.
- `Column.isDone` : identifie la colonne de fin ; `Card.completedAt` est renseigné au passage.
- `ActivityLog.metadata` : JSON non structuré (titre, colonne source/cible, etc.).
- `Notification.link` : route SPA à ouvrir.

## 4. Autorisations

| Action                                   | Admin global | Propriétaire | Manager du projet | Membre | Public |
| ---------------------------------------- | :----------: | :----------: | :---------------: | :----: | :----: |
| Lire un projet privé                     |      ✓       |      ✓       |         ✓         |   ✓    |   ✗    |
| Lire un projet public                    |      ✓       |      ✓       |         ✓         |   ✓    |   ✓    |
| Modifier projet / membres                |      ✓       |      ✓       |         ✓         |   ✗    |   ✗    |
| Supprimer un projet                      |      ✓       |      ✓       |         ✗         |   ✗    |   ✗    |
| Créer/déplacer une carte, commenter      |      ✓       |      ✓       |         ✓         |   ✓    |   ✗    |
| Modifier colonnes / tableau              |      ✓       |      ✓       |         ✓         |   ✗    |   ✗    |
| Supprimer une carte                      |      ✓       |      ✓       |         ✓         | créateur | ✗    |

Règles supplémentaires :

- Un utilisateur assigné doit être membre du projet (ou propriétaire).
- Une colonne ne peut être supprimée si elle contient des cartes, ni si c'est la dernière.
- Les cartes terminées ne peuvent pas être créées directement dans la colonne de fin.

## 5. Déplacement et limite WIP

`POST /api/cards/:id/move` reçoit `{ columnId, position }`.

1. Vérification de l'accès à la carte et de l'appartenance de la colonne cible au même tableau.
2. Si la colonne cible diffère de la source et possède `wipLimit`, comptage des cartes :
   `count >= limit` ⇒ `409 CONFLICT`, aucun déplacement.
3. Récupération des listes source et cible ordonnées (hors carte déplacée).
4. Insertion à la position bornée `[0, longueur]`, réindexation dans une transaction.
5. Mise à jour de `completedAt` si la cible est une colonne de fin, sinon remise à `NULL`.
6. Journalisation (`card.moved`) et notification éventuelle à l'assigné.

L'interface optimise le rendu en rechargeant le tableau silencieusement après succès ;
en cas de 409, un toast explique le blocage et l'état serveur reste inchangé.

## 6. API : conventions

- Base : `/api`.
- Réponses succès : `{ "data": ... }` (ou `204` sans corps).
- Erreurs : `{ "error": { "code", "message", "details? } }`.
- Codes : `BAD_REQUEST` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403),
  `NOT_FOUND` (404), `CONFLICT` (409), `VALIDATION_ERROR` (400), `RATE_LIMITED` (429).
- Authentification : `Authorization: Bearer <JWT>` sur toutes les routes sauf
  `/auth/register`, `/auth/login` et `/health`.
- Pagination : les listes exposées utilisent une limite (`limit`) ; les évolutions ajouteront
  `page`/`cursor`.

Référence détaillée : [`API.md`](./API.md).

## 7. Front-end

- **État** : Redux Toolkit pour la session (utilisateur, token, initialisation, erreurs).
  Les données métier sont chargées localement par page (état serveur simple), ce qui limite
  la complexité du MVP ; une migration vers RTK Query est prévue.
- **DnD** : `@dnd-kit` avec capteurs pointeur (seuil 6 px) et clavier (`sortableKeyboardCoordinates`).
  Chaque carte expose une poignée dédiée avec attributs ARIA fournis par dnd-kit.
- **Accessibilité** : structure sémantique, `aria-label`, focus visible, contrastes AA visés,
  modales `role="dialog"` avec fermeture Échap, barre de progression ARIA.
- **i18n** : dictionnaires FR/EN, préférence stockée dans `localStorage`, fallback français.
- **Design** : CSS natif responsive, cartes projet, colonnes horizontales défilantes,
  modale de détail en deux colonnes, adaptation mobile.

## 8. Déploiement cible

```
Internet
   │
 WAF / CDN
   │
 Load balancer (TLS 1.2+)
   ├── Pods API (Kubernetes, HPA)
   └── Static SPA (CDN / Nginx)
           │
     PostgreSQL managé (multi-AZ)
     Redis managé
     Stockage objet S3 (pièces jointes, roadmap)
```

- Images conteneurisées, déploiement blue/green ou canary.
- Secrets injectés par vault, jamais dans les images.
- CI : lint → typecheck → tests → build → scan dépendances → image → staging → E2E → production.
- Observabilité : logs JSON centralisés, métriques Prometheus, traces OpenTelemetry,
  alertes sur 5xx, latence p95, saturation CPU/mémoire et connexions PostgreSQL.

Les fichiers `docker-compose.yml` fournissent PostgreSQL et Redis pour le développement local.
La conteneurisation applicative et les manifestes Kubernetes restent à finaliser pour la mise
en production (voir backlog technique).
