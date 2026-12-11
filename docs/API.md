# API REST — Kanban Flow

Base URL : `http://localhost:4000/api` en développement.

Toutes les routes (sauf `POST /auth/register`, `POST /auth/login` et `GET /health`)
exigent :

```http
Authorization: Bearer <JWT>
```

## Conventions

- Succès : `{ "data": ... }`, ou `204 No Content`.
- Erreur : `{ "error": { "code": "...", "message": "...", "details": ... } }`.
- Dates : ISO 8601 (`2026-12-11T10:00:00.000Z`).
- Identifiants : cuid.

## Authentification

| Méthode | Route              | Corps                                  | Réponse              |
| ------- | ------------------ | -------------------------------------- | -------------------- |
| POST    | `/auth/register`   | `{ name, email, password }`            | `201 { token, user }`|
| POST    | `/auth/login`      | `{ email, password }`                  | `{ token, user }`    |
| GET     | `/auth/me`         | —                                      | `{ user }`           |
| PATCH   | `/auth/password`   | `{ currentPassword, newPassword }`     | `{ ok: true }`       |

Le premier compte créé reçoit le rôle global `ADMIN` ; les suivants sont `MEMBER`.
Le mot de passe doit contenir 8 à 72 caractères. Login/register sont limités à
50 requêtes par fenêtre de 15 minutes et par IP.

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "admin@kanban.local", "password": "Admin123!" }
```

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "cmxi...",
    "email": "admin@kanban.local",
    "name": "Alice Admin",
    "role": "ADMIN"
  }
}
```

## Utilisateurs

| Méthode | Route          | Description                                      |
| ------- | -------------- | ------------------------------------------------ |
| GET     | `/users`       | Annuaire (`?search=`, `?limit=1..100`)           |
| GET     | `/users/:id`   | Détail public                                    |
| PATCH   | `/users/me`    | Mise à jour `{ name?, avatarUrl? }`              |

## Projets

| Méthode | Route                              | Description                                      |
| ------- | ---------------------------------- | ------------------------------------------------ |
| GET     | `/projects`                        | Projets accessibles (`?includeArchived=true`)    |
| POST    | `/projects`                        | Création + tableau principal + colonnes défaut   |
| GET     | `/projects/:id`                    | Projet avec membres et tableaux                  |
| PATCH   | `/projects/:id`                    | Nom, description, visibilité, archivage          |
| DELETE  | `/projects/:id`                    | Propriétaire ou admin global                     |
| POST    | `/projects/:id/members`            | `{ userId? | email?, role? }`                    |
| DELETE  | `/projects/:id/members/:userId`    | Retire un membre (pas le propriétaire)           |
| GET     | `/projects/:id/activity`           | 50 dernières activités du projet                 |
| GET     | `/projects/:id/report`             | Indicateurs analytiques                          |

Rôles projet : `ADMIN`, `MANAGER`, `MEMBER`. Visibilité : `PRIVATE`, `PUBLIC`.

```http
POST /api/projects
Content-Type: application/json

{
  "name": "Lancement Produit",
  "description": "Préparation du lancement",
  "visibility": "PRIVATE"
}
```

Colonnes créées par défaut : `Backlog`, `À faire`, `En cours` (WIP 3), `En revue` (WIP 3),
`Terminé` (`isDone = true`).

## Tableaux et colonnes

| Méthode | Route                          | Corps / description                          |
| ------- | ------------------------------ | -------------------------------------------- |
| POST    | `/projects/:projectId/boards`  | `{ name }`                                   |
| GET     | `/boards/:id`                  | Colonnes + cartes + projet + membres         |
| PATCH   | `/boards/:id`                  | `{ name }`                                   |
| DELETE  | `/boards/:id`                  | —                                            |
| POST    | `/boards/:id/columns`          | `{ name, wipLimit?, isDone? }`               |
| PATCH   | `/columns/:id`                 | `{ name?, wipLimit?, isDone? }`              |
| DELETE  | `/columns/:id`                 | Refusée si cartes présentes ou dernière       |

Réponse `GET /boards/:id` (extrait) :

```json
{
  "data": {
    "id": "board_1",
    "name": "Roadmap Q1",
    "project": { "id": "proj_1", "name": "Lancement Produit", "members": [] },
    "columns": [
      {
        "id": "col_1",
        "name": "En cours",
        "position": 2,
        "wipLimit": 3,
        "isDone": false,
        "cards": [
          {
            "id": "card_1",
            "title": "Maquetter le tableau de bord",
            "priority": "HIGH",
            "columnId": "col_1",
            "assignee": { "id": "user_1", "name": "Mia Membre" },
            "_count": { "comments": 2, "checklist": 0 }
          }
        ]
      }
    ]
  }
}
```

## Cartes

| Méthode | Route                    | Corps / description                                             |
| ------- | ------------------------ | --------------------------------------------------------------- |
| POST    | `/boards/:boardId/cards` | `{ columnId, title, description?, priority?, dueDate?, assigneeId?, tags? }` |
| GET     | `/cards/:id`             | Détail + commentaires + checklist + colonne + projet            |
| PATCH   | `/cards/:id`             | Champs modifiables (mêmes clés, hors colonne)                   |
| DELETE  | `/cards/:id`             | Créateur, manager, propriétaire ou admin                        |
| POST    | `/cards/:id/move`        | `{ columnId, position }`                                        |
| POST    | `/cards/:id/comments`    | `{ body }`                                                      |
| PATCH   | `/comments/:id`          | `{ body }` (auteur ou admin)                                    |
| DELETE  | `/comments/:id`          | Auteur ou admin                                                 |
| POST    | `/cards/:id/checklist`   | `{ text }`                                                      |
| PATCH   | `/checklist/:id`         | `{ text?, done? }`                                              |
| DELETE  | `/checklist/:id`         | —                                                               |
| GET     | `/cards/:id/activity`    | Historique de la carte                                          |
| GET     | `/boards/:id/activity`   | Historique du tableau                                           |

Priorités : `LOW`, `MEDIUM`, `HIGH`, `URGENT`.
Création dans une colonne `isDone` : refusée. Limite WIP atteinte : `409`.

```http
POST /api/boards/board_1/cards
Content-Type: application/json

{
  "columnId": "col_2",
  "title": "Rédiger les specs",
  "priority": "URGENT",
  "dueDate": "2026-12-20T12:00:00.000Z",
  "tags": ["specs", "mvp"]
}
```

```http
POST /api/cards/card_1/move
Content-Type: application/json

{ "columnId": "col_1", "position": 0 }
```

Erreur WIP :

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "La limite WIP de la colonne « En cours » est atteinte (3)"
  }
}
```

## Notifications

| Méthode | Route                        | Description                          |
| ------- | ---------------------------- | ------------------------------------ |
| GET     | `/notifications`             | `?unread=true`, `?limit=1..100`      |
| GET     | `/notifications/unread-count`| `{ data: { count } }`                |
| PATCH   | `/notifications/:id/read`    | Marque une notification comme lue    |
| POST    | `/notifications/read-all`    | Marque tout comme lu                 |

## Rapport

`GET /api/projects/:id/report` :

```json
{
  "data": {
    "project": { "id": "proj_1", "name": "Lancement Produit" },
    "totals": {
      "cards": 7,
      "done": 1,
      "overdue": 1,
      "completionRate": 14,
      "averageLeadTimeHours": 26.4
    },
    "byColumn": [
      { "id": "col_1", "boardId": "board_1", "name": "Backlog", "count": 2, "wipLimit": null, "isDone": false }
    ],
    "byAssignee": [
      { "userId": "user_1", "name": "Mia Membre", "total": 2, "done": 0, "overdue": 0 }
    ],
    "byPriority": [
      { "priority": "LOW", "count": 2 },
      { "priority": "MEDIUM", "count": 2 },
      { "priority": "HIGH", "count": 2 },
      { "priority": "URGENT", "count": 1 }
    ],
    "overdueCards": [
      { "id": "card_1", "title": "…", "dueDate": "2026-12-01T12:00:00.000Z", "columnName": "En cours", "assignee": "Mia Membre" }
    ]
  }
}
```

## Codes d'erreur

| Code               | HTTP | Signification                                  |
| ------------------ | ---- | ---------------------------------------------- |
| `VALIDATION_ERROR` | 400  | Corps ou query invalide (détails Zod)          |
| `BAD_REQUEST`      | 400  | Règle métier simple                            |
| `UNAUTHORIZED`     | 401  | Token absent, invalide ou expiré               |
| `FORBIDDEN`        | 403  | Droits insuffisants                            |
| `NOT_FOUND`        | 404  | Ressource inexistante ou inaccessible          |
| `CONFLICT`         | 409  | Unicité, limite WIP, suppression interdite     |
| `RATE_LIMITED`     | 429  | Trop de tentatives d'authentification          |
| `INTERNAL_ERROR`   | 500  | Erreur serveur (sans stack en production)      |
