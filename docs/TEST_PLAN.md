# Plan de tests et assurance qualité — Kanban Flow

## 1. Objectifs

- Vérifier les parcours critiques : authentification, création de projet, tableau, carte,
  déplacement, WIP, commentaire, notification, rapport.
- Garantir la non-régression des règles d'autorisation et des transitions de cartes.
- Atteindre une couverture ≥ 80 % sur le code métier critique (règles, autorisations, services).
- Valider les exigences non fonctionnelles : performance, sécurité, accessibilité, compatibilité.

## 2. Niveaux et outils

| Niveau            | Périmètre                                   | Outils                                  | Statut MVP |
| ----------------- | ------------------------------------------- | --------------------------------------- | ---------- |
| Unitaires         | règles WIP, bornage des positions, complétion | Vitest                                | En place   |
| Intégration API   | routes + Prisma + PostgreSQL                | Vitest + Supertest + base de test       | À compléter|
| End-to-end        | parcours navigateur                         | Playwright ou Cypress                   | À compléter|
| Performance       | API et rendu tableau                        | k6 ou JMeter                            | À compléter|
| Sécurité          | OWASP Top 10, auth, dépendances             | OWASP ZAP, npm audit                    | Partiel    |
| Accessibilité     | WCAG 2.1 AA                                 | axe-core, Lighthouse, test clavier      | Partiel    |

## 3. Tests automatisés actuels

```bash
npm test        # Vitest — apps/api/tests
npm run typecheck
npm run build
```

La web app dispose également de tests de composants (`apps/web/src/components/Avatar.test.tsx`)
avec Vitest + React Testing Library (initiales, limites, image).

Couverture existante (`apps/api/tests/boardRules.test.ts`) :

| Cas                                              | Attendu                         |
| ------------------------------------------------ | ------------------------------- |
| WIP non atteint                                  | déplacement autorisé            |
| WIP atteint                                      | `ApiError` 409                  |
| Pas de limite WIP                                | aucune restriction              |
| Position négative / hors borne / NaN / décimale  | bornage correct                 |
| Taux de complétion (0, 33 %, 75 %)               | arrondi correct                 |

### Tests d'intégration à ajouter (priorité haute)

1. `POST /auth/register` : email dupliqué → 409, premier compte ADMIN.
2. `POST /auth/login` : mot de passe invalide → 401 générique.
3. `GET /api/projects` : ne retourne que les projets accessibles.
4. `POST /api/projects/:id/members` : non-manager → 403.
5. `POST /boards/:id/cards` : colonne d'un autre tableau → 400.
6. `POST /cards/:id/move` : dépassement WIP → 409 et aucun changement de position.
7. Déplacement inter-colonnes : réindexation source/cible et `completedAt`.
8. Suppression de colonne non vide → 409 ; dernière colonne → 403.
9. Commentaire : notification à l'assigné et au créateur, pas à l'auteur.
10. Rapport : cohérence total/terminées/en retard après déplacements.

### Tests E2E à ajouter (Playwright/Cypress)

| Scénario | Étapes | Résultat attendu |
| -------- | ------ | ---------------- |
| Connexion | login démo → projets | tableau de bord visible, token persisté |
| Création projet | nouveau projet → ouverture | tableau principal avec 5 colonnes |
| Création carte | ajout rapide → Entrée | carte visible, toast, compteur colonne +1 |
| Édition carte | ouvrir → modifier → sauver | champs persistés après rechargement |
| DnD souris | carte A → colonne B | position et colonne persistées |
| DnD clavier | focus poignée → flèches → Espace | déplacement effectif |
| Limite WIP | 4e carte vers colonne limitée à 3 | toast 409, carte inchangée |
| Commentaire | saisir → envoyer | commentaire listé, compteur +1 |
| Notification | assignment par un autre compte | badge, centre de notifications |
| Rapport | ouvrir le rapport | KPIs cohérents avec le tableau |
| Session expirée | token corrompu → action | redirection login, message |
| Responsive | viewport 375 px | tableau défilant, modales utilisables |

## 4. Tests non fonctionnels

### Performance

- Objectif : 95 % des pages < 300 ms en conditions normales (hors réseau).
- 500 utilisateurs concurrents simulés ; latence API p95 < 500 ms.
- Scénarios k6/JMeter : lecture tableau 20 colonnes × 20 cartes, 10 mouvements/s,
  20 commentaires/s, rapport projet.
- Surveillance : temps de réponse, taux d'erreur, connexions PostgreSQL, mémoire Node.

### Sécurité

- Vérifier l'absence de secret dans le dépôt et les logs.
- Tests d'autorisation horizontale : un membre ne doit jamais lire un projet privé non partagé.
- Tests d'injection SQL (Prisma paramétré), XSS (React échappe le contenu ; pas de `dangerouslySetInnerHTML`).
- CSRF : API sans cookie de session, JWT en en-tête ; CORS restreint.
- Brute force : rate limiting login/register, verrouillage (roadmap).
- Dépendances : `npm audit` doit rester à 0 vulnérabilité critique/haute.
- En-têtes : helmet, `X-Powered-By` désactivé, TLS 1.2+ en production.

### Accessibilité

- Navigation complète au clavier, focus visible, piège de focus dans les modales (à renforcer).
- DnD clavier via `@dnd-kit` (capteur clavier + annonces).
- Contrastes ≥ 4,5:1, labels explicites, `aria-live` sur les toasts, `role="progressbar"`.
- Audit axe-core sur login, projets, tableau, modale carte, rapport.
- Zoom 200 % sans perte de fonctionnalité.

### Compatibilité

- Chrome, Edge, Firefox, Safari (2 dernières versions).
- Responsive : 375, 768, 1280, 1920 px.
- FR/EN, formats de date localisés.

## 5. Pipeline CI

```text
commit
  → npm ci
  → prisma generate
  → typecheck (API + web)
  → tests unitaires
  → build (API + web)
  → npm audit (seuil high)
  → (à venir) tests d'intégration PostgreSQL
  → (à venir) E2E sur preview
  → (à venir) scan image + déploiement staging
```

Le workflow est fourni dans `.github/workflows/ci.yml`. Un échec de typecheck, de test
ou d'audit bloque la fusion.

## 6. Recette et mise en production

### Jeu de données de recette

- 1 admin, 2 managers, 5 membres.
- 3 projets (privé, public, archivé), 4 tableaux, 5 colonnes dont une Done.
- 40 cartes réparties, 6 en retard, 10 terminées, 3 assignés différents.
- 1 colonne à WIP 2 volontairement saturée.

### Checklist de mise en production

- [ ] Migrations/schéma appliqués et sauvegarde préalable effectuée.
- [ ] Variables d'environnement et secrets validés (JWT, DB, CORS).
- [ ] TLS actif, WAF et restriction réseau PostgreSQL.
- [ ] Tests unitaires/intégration/E2E verts sur le commit déployé.
- [ ] Audit dépendances sans vulnérabilité haute/critique.
- [ ] Vérification des parcours critiques sur staging avec le jeu de recette.
- [ ] Monitoring, alertes 5xx/latence/saturation et dashboards actifs.
- [ ] Plan de rollback (blue/green ou canary) et sauvegarde récente.
- [ ] Documentation API et manuel utilisateur à jour.
- [ ] Communication de lancement et support de première semaine prêts.

### Critères de sortie (Definition of Done)

- Code revu, typé, sans avertissement bloquant.
- Tests unitaires et scénarios E2E critiques verts.
- Documentation mise à jour (API, architecture, backlog).
- Règles métier validées par le PO sur staging.
- Performance et sécurité conformes aux seuils définis.
- Déploiement automatisé reproductible et rollback documenté.

## 7. Suivi qualité

| Indicateur                    | Cible                         |
| ----------------------------- | ----------------------------- |
| Couverture code critique      | ≥ 80 %                        |
| Tests unitaires API           | 100 % verts                   |
| Vulnérabilités high/critical  | 0                             |
| Bugs critiques ouverts        | 0 avant production            |
| Latence API p95 (staging)     | < 500 ms                      |
| Accessibilité (axe, pages clés)| 0 erreur critique            |
| Taux de réussite E2E          | 100 % des scénarios critiques |
