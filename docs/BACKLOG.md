# Backlog produit — Kanban Flow

Légende statut : **MVP** = livré dans ce dépôt · **MVP+** = cœur prévu, partiellement livré ·
**Roadmap** = hors périmètre du MVP actuel.

## A. Authentification et sécurité

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US01 | En tant que visiteur, je veux créer un compte par email afin d'accéder à l'application. | Email unique, mot de passe 8–72 caractères, compte créé et session ouverte, premier compte admin. | MVP |
| US02 | En tant qu'utilisateur, je veux me connecter avec email et mot de passe afin de retrouver mes projets. | JWT retourné, erreur générique si identifiants invalides, limitation du débit. | MVP |
| US03 | En tant qu'utilisateur connecté, je veux changer mon mot de passe afin de sécuriser mon compte. | Ancien mot de passe vérifié, nouveau hash bcrypt, réponse sans donnée sensible. | MVP |
| US04 | En tant que visiteur, je veux réinitialiser mon mot de passe par email afin de récupérer mon compte. | Lien signé à durée limitée, token à usage unique, email envoyé. | Roadmap |
| US05 | En tant qu'utilisateur, je veux me connecter via Google ou Microsoft afin d'éviter un mot de passe supplémentaire. | OAuth2, rattachement de compte, scopes minimaux. | Roadmap |
| US06 | En tant qu'administrateur, je veux activer le MFA TOTP afin de renforcer la sécurité. | Enrôlement QR, codes de secours, exigence par rôle. | Roadmap |
| US07 | En tant que responsable sécurité, je veux verrouiller un compte après N échecs afin de limiter le brute force. | Seuil configurable, déverrouillage temporaire, événement journalisé. | Roadmap |
| US08 | En tant qu'administrateur, je veux consulter un journal d'audit sécurité afin de tracer les accès sensibles. | Connexions, changements de rôle, suppressions, filtres par date/utilisateur. | Roadmap |
| US09 | En tant qu'utilisateur, je veux être déconnecté à l'expiration de ma session afin d'éviter un accès non autorisé. | 401 → nettoyage du token → redirection vers login avec message. | MVP |
| US10 | En tant qu'administrateur, je veux faire tourner les refresh tokens afin de réduire le risque de vol. | Access token court, refresh token révocable, rotation et détection de réutilisation. | Roadmap |

## B. Projets et permissions

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US11 | En tant que membre, je veux créer un projet afin de regrouper mes tableaux. | Nom requis, visibilité privée par défaut, tableau principal et colonnes créés. | MVP |
| US12 | En tant que propriétaire, je veux rendre un projet privé ou public afin de contrôler sa visibilité. | Projet public lisible par tout authentifié, écriture toujours restreinte. | MVP |
| US13 | En tant que manager, je veux ajouter un membre par email afin de collaborer. | Utilisateur existant requis, rôle par défaut MEMBER, notification envoyée. | MVP |
| US14 | En tant que manager, je veux changer le rôle d'un membre afin d'ajuster ses droits. | Rôles ADMIN/MANAGER/MEMBER, mise à jour idempotente, activité journalisée. | MVP |
| US15 | En tant que manager, je veux retirer un membre afin de révoquer son accès. | Propriétaire non retirable, accès révoqué immédiatement. | MVP |
| US16 | En tant que propriétaire, je veux archiver un projet afin de le masquer sans le supprimer. | Projet exclu par défaut, inclus avec `includeArchived`. | MVP |
| US17 | En tant que propriétaire, je veux supprimer un projet afin de nettoyer l'espace de travail. | Confirmation côté client, suppression en cascade, réservée au propriétaire/admin. | MVP |
| US18 | En tant que manager, je veux dupliquer un projet afin de réutiliser sa structure. | Copie des colonnes et cartes, nouveau propriétaire, historique non copié. | Roadmap |
| US19 | En tant que manager, je veux consulter les membres et leurs droits afin de vérifier les accès. | Liste avec nom, email, rôle, propriétaire identifié. | MVP |
| US20 | En tant qu'admin global, je veux accéder à tous les projets afin d'assurer le support. | Accès en lecture/écriture selon rôle global, actions journalisées. | MVP |

## C. Tableaux et colonnes

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US21 | En tant que manager, je veux créer un tableau dans un projet afin d'organiser un flux. | Nom requis, colonnes par défaut, tableau listé dans le projet. | MVP |
| US22 | En tant que manager, je veux ajouter une colonne afin d'adapter le flux. | Nom, position en fin, limite WIP optionnelle, colonne de fin optionnelle. | MVP |
| US23 | En tant que manager, je veux modifier une colonne afin de la renommer ou changer sa limite. | Limite refusée si inférieure au nombre de cartes, activité journalisée. | MVP |
| US24 | En tant que manager, je veux supprimer une colonne vide afin de simplifier le tableau. | Refus si cartes présentes ou dernière colonne, confirmation. | MVP |
| US25 | En tant que manager, je veux définir une limite WIP afin de limiter le travail en cours. | Badge visuel, création/mouvement bloqués à la limite, message explicite. | MVP |
| US26 | En tant que manager, je veux marquer une colonne comme « terminée » afin de calculer la complétion. | `isDone`, horodatage `completedAt` au passage, rapport mis à jour. | MVP |
| US27 | En tant que manager, je veux réordonner les colonnes afin de refléter le flux réel. | Positions persistées, ordre stable après rechargement. | Roadmap |
| US28 | En tant que manager, je veux créer un tableau depuis un template afin de gagner du temps. | Templates Scrum/Kanban/support, colonnes et WIP préconfigurés. | Roadmap |
| US29 | En tant que manager, je veux dupliquer un tableau afin de décliner un processus. | Copie colonnes + cartes, positions conservées, nom personnalisable. | Roadmap |

## D. Cartes et flux de travail

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US30 | En tant que membre, je veux créer une carte avec un titre afin de capturer rapidement une tâche. | Visible immédiatement, position en fin de colonne, auteur enregistré. | MVP |
| US31 | En tant que membre, je veux éditer une carte afin d'enrichir son contenu. | Titre, description, priorité, échéance, responsable, étiquettes. | MVP |
| US32 | En tant que membre, je veux assigner une carte à un membre du projet afin de clarifier la responsabilité. | Seuls les membres/propriétaire proposés, notification à l'assigné. | MVP |
| US33 | En tant que membre, je veux définir une priorité afin de faciliter le tri. | LOW/MEDIUM/HIGH/URGENT, indicateur visuel et rapport. | MVP |
| US34 | En tant que membre, je veux définir une échéance afin de suivre les délais. | Date affichée, état « en retard » si dépassée et non terminée. | MVP |
| US35 | En tant que membre, je veux ajouter des étiquettes afin de catégoriser les cartes. | Jusqu'à 10 étiquettes, affichage limité sur la carte, déduplication. | MVP |
| US36 | En tant que membre, je veux cocher une checklist afin de suivre les sous-tâches. | Ajout, suppression, progression visible, compteur sur la carte. | MVP |
| US37 | En tant que membre, je veux déplacer une carte par glisser-déposer afin de refléter son avancement. | DnD souris et clavier, réordonnancement, persistance, blocage WIP. | MVP |
| US38 | En tant que membre, je veux ouvrir une carte depuis une notification afin d'aller directement à la tâche. | Lien profond `/boards/:id?card=:id`, modale ouverte. | MVP |
| US39 | En tant que manager, je veux exiger une validation pour passer en Done afin de garantir la qualité. | Règle configurable, transition refusée sans approbation, audit. | Roadmap |
| US40 | En tant que membre, je veux lier des cartes par dépendance afin de visualiser les blocages. | Dépendances entrantes/sortantes, blocage visuel, prévention des cycles. | Roadmap |
| US41 | En tant que membre, je veux joindre un fichier à une carte afin de partager un livrable. | Upload S3, taille/type limités, virus scan, suppression. | Roadmap |
| US42 | En tant que membre, je veux rechercher et filtrer les cartes afin de retrouver une tâche. | Recherche texte, filtres responsable/priorité/étiquette, état vide. | Roadmap |
| US43 | En tant que membre, je veux archiver une carte terminée afin de désencombrer le tableau. | Carte masquée mais restaurable, activité conservée. | Roadmap |

## E. Collaboration et notifications

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US44 | En tant que membre, je veux commenter une carte afin de discuter du travail. | Corps 1–5000 caractères, auteur et date, compteur mis à jour. | MVP |
| US45 | En tant que membre, je veux supprimer mon commentaire afin de corriger une erreur. | Auteur ou admin uniquement, confirmation, activité conservée. | MVP |
| US46 | En tant que membre, je veux mentionner un collègue avec @ afin de l'alerter. | Détection utilisateur, notification ciblée, lien vers la carte. | Roadmap |
| US47 | En tant que membre, je veux recevoir des notifications in-app afin de suivre les événements qui me concernent. | Badge non lus, centre de notifications, marquage lu. | MVP |
| US48 | En tant qu'utilisateur, je veux configurer mes préférences de notification afin de réduire le bruit. | Par type et canal (in-app/email), respect au moment de l'envoi. | Roadmap |
| US49 | En tant que membre, je veux consulter la timeline d'une carte afin de comprendre son historique. | Actions horodatées, acteur, ordre antéchronologique, limite. | MVP |
| US50 | En tant que membre, je veux recevoir un email pour les assignations afin d'être alerté hors application. | Email transactionnel, lien profond, désinscription. | Roadmap |
| US51 | En tant que membre, je veux voir l'activité récente d'un tableau afin de suivre l'équipe. | 50 derniers événements, acteurs, types d'action. | MVP |

## F. Reporting et analytics

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US52 | En tant que manager, je veux voir les KPIs d'un projet afin de piloter la livraison. | Total, terminées, en retard, taux de complétion, délai moyen. | MVP |
| US53 | En tant que manager, je veux voir la charge par membre afin d'équilibrer le travail. | Tableau total/terminées/en retard par assigné. | MVP |
| US54 | En tant que manager, je veux voir la répartition par colonne et priorité afin d'identifier les goulots. | Barres par colonne avec limite WIP, comptage par priorité. | MVP |
| US55 | En tant que manager, je veux un burndown de sprint afin de suivre la trajectoire. | Axes dates/points, ligne idéale, mise à jour quotidienne. | Roadmap |
| US56 | En tant que manager, je veux mesurer lead time et cycle time afin d'améliorer le flux. | Temps création→fin et premier mouvement→fin, médiane/p95. | Roadmap |
| US57 | En tant qu'admin, je veux exporter les tâches en CSV afin d'analyser hors application. | Téléchargement, colonnes documentées, échappement correct. | Roadmap |
| US58 | En tant que manager, je veux exporter un rapport PDF afin de le partager. | Mise en page, filtres appliqués, date de génération. | Roadmap |
| US59 | En tant que manager, je veux programmer un rapport périodique afin d'automatiser le suivi. | Fréquence, destinataires, historique d'envoi. | Roadmap |

## G. API, intégrations et automatisation

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US60 | En tant que développeur, je veux une API REST documentée afin d'intégrer l'outil. | Contrats stables, erreurs normalisées, documentation à jour. | MVP |
| US61 | En tant que développeur, je veux m'authentifier par token afin d'appeler l'API. | JWT Bearer, expiration, 401 clair. | MVP |
| US62 | En tant qu'admin, je veux abonner un webhook afin d'intégrer la CI/CD. | Événements signés, retries, journal des livraisons. | Roadmap |
| US63 | En tant qu'équipe, je veux recevoir les notifications dans Slack/Teams afin de rester informés. | Connecteur OAuth, mapping canal, messages formatés. | Roadmap |
| US64 | En tant que membre, je veux synchroniser mes échéances avec Google Calendar/Outlook. | OAuth, création/mise à jour d'événements, suppression. | Roadmap |
| US65 | En tant qu'admin, je veux importer des utilisateurs depuis LDAP/AD afin de simplifier les comptes. | Synchronisation périodique, mapping rôles, désactivation. | Roadmap |

## H. Accessibilité, internationalisation et mobile

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US66 | En tant qu'utilisateur, je veux naviguer au clavier afin d'utiliser l'application sans souris. | Focus visible, DnD clavier, ordre logique, Échap ferme les modales. | MVP |
| US67 | En tant qu'utilisateur malvoyant, je veux une interface conforme WCAG 2.1 AA. | Contrastes, libellés ARIA, alternatives textuelles, zoom 200 %. | MVP+ |
| US68 | En tant qu'utilisateur, je veux basculer l'interface en français ou anglais. | Dictionnaires FR/EN, préférence persistée, labels serveur stables. | MVP |
| US69 | En tant qu'utilisateur mobile, je veux utiliser le tableau sur petit écran. | Colonnes défilantes, modales adaptées, cibles tactiles ≥ 44 px. | MVP+ |
| US70 | En tant qu'utilisateur mobile, je veux installer l'application en PWA afin d'y accéder rapidement. | Manifest, service worker, cache lecture, mises à jour. | Roadmap |

## I. Erreurs, cas limites et robustesse

| ID    | User story | Critères d'acceptation | Statut |
| ----- | ---------- | ---------------------- | ------ |
| US71 | En tant qu'utilisateur, je veux être averti si ma session expire afin de me reconnecter sans perdre le contexte. | Interception 401, redirection login, retour à la page d'origine. | MVP |
| US72 | En tant qu'utilisateur, je veux éviter les doubles créations en cas de double clic. | Boutons désactivés pendant l'appel, idempotence côté client. | MVP |
| US73 | En tant qu'utilisateur, je veux voir un message clair si une limite WIP bloque mon déplacement. | Toast explicite, carte replacée, tableau rechargé depuis le serveur. | MVP |
| US74 | En tant qu'utilisateur, je veux pouvoir réessayer après une erreur réseau. | État d'erreur avec bouton « Réessayer », aucune perte de formulaire. | MVP+ |
| US75 | En tant que manager, je veux être empêché de créer une carte dans une colonne terminée. | Colonne Done sans formulaire d'ajout, API renvoie 400. | MVP |
| US76 | En tant que manager, je veux être empêché de supprimer la dernière colonne d'un tableau. | Erreur 403 explicite, structure minimale garantie. | MVP |
| US77 | En tant que membre, je veux que mes modifications soient visibles après rechargement afin d'éviter les conflits silencieux. | Rechargement silencieux après mutation, positions recalculées. | MVP |
| US78 | En tant qu'administrateur, je veux des erreurs serveur sans fuite d'information en production. | Stack masquée si `NODE_ENV=production`, identifiant de corrélation prévu. | MVP+ |
| US79 | En tant qu'utilisateur, je veux reprendre mon travail après un redémarrage du serveur. | Données persistées PostgreSQL, transactions atomiques pour les déplacements. | MVP |
| US80 | En tant qu'équipe, je veux une sauvegarde et une restauration testées afin de garantir la reprise. | Snapshots quotidiens, WAL, RPO 1 h / RTO 2 h, exercice trimestriel. | Roadmap |

---

**Total : 80 user stories**, dont 42 livrées ou couvertes par le MVP actuel.
Les priorités de la roadmap suivent le cahier des charges : T1 PWA/intégrations Slack,
T2 analytics/automatisations, T3 mobile natif/IA, T4 multi-tenant/marketplace.
