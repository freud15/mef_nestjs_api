# crud_mef

API REST NestJS qui sert de pont entre deux bases PostgreSQL indépendantes :

- **`access`** — comptes, rôles et sessions de l'API. Le schéma appartient au projet et est géré par des migrations Drizzle.
- **`crud`** — données métier (table `users`). Le schéma appartient à un autre système : il est introspecté, jamais modifié.

Il n'y a aucun lien entre les deux bases : l'authentification se fait uniquement dans `access`, les données dans `crud`.

## Stack

- NestJS 12 (ESM), Node.js, TypeScript
- Drizzle ORM + Drizzle Kit
- PostgreSQL (deux bases)
- Zod pour la validation (`StandardSchemaValidationPipe`)
- Vitest pour les tests
- pnpm

## Prérequis

- Node.js ≥ 20.6 (`--env-file` est utilisé par les scripts)
- pnpm
- Deux bases PostgreSQL accessibles, déjà créées

## Démarrage

1. Installer les dépendances :

   ```bash
   pnpm install
   ```

2. Créer les bases si elles n'existent pas (Drizzle ne crée jamais la base elle-même) :

   ```bash
   createdb crud_mef_access
   createdb crud_mef_crud
   ```

3. Copier l'environnement et adapter les URL :

   ```bash
   cp .env.example .env
   ```

4. Renseigner `ACCESS_DATABASE_URL` et `CRUD_DATABASE_URL` dans `.env`.

5. Appliquer les migrations sur la base `access` :

   ```bash
   pnpm db:migrate:access
   ```

6. Créer les comptes de connexion :

   ```bash
   pnpm seed:access
   ```

   Sans comptes dans `accounts`, `POST /auth/login` échoue pour tout le monde. Le seed ne fait rien si les variables `SEED_*_EMAIL` / `SEED_*_PASSWORD` sont absentes ou vides, et ne met pas à jour un compte existant.

7. Lancer le serveur :

   ```bash
   pnpm start:dev
   ```

L'API écoute sur `http://localhost:3000` par défaut.

## Variables d'environnement

| Variable | Obligatoire | Défaut | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | non | `development` | `development`, `test` ou `production` |
| `PORT` | non | `3000` | Port d'écoute |
| `ACCESS_DATABASE_URL` | **oui** | — | URL PostgreSQL de la base `access` |
| `CRUD_DATABASE_URL` | **oui** | — | URL PostgreSQL de la base `crud` |
| `WEB_ORIGINS` | non | vide | Origines front autorisées, séparées par des virgules (ex. `http://localhost:5173,https://app.example.com`) |
| `SEED_ADMIN_EMAIL` | non | — | Email du compte `admin` créé par le seed |
| `SEED_ADMIN_PASSWORD` | non | — | Mot de passe du compte `admin` (4 caractères minimum) |
| `SEED_LECTEUR_EMAIL` | non | — | Email du compte `lecteur` créé par le seed |
| `SEED_LECTEUR_PASSWORD` | non | — | Mot de passe du compte `lecteur` (4 caractères minimum) |
| `OBSERVE_APP_KEY` | non | — | Clé NestJS Observe (télémétrie inactive si absente) |
| `OBSERVE_APP_SECRET` | non | — | Secret NestJS Observe |

Les deux URL de base sont validées au démarrage : si l'une manque, l'application refuse de démarrer. Si `WEB_ORIGINS` est vide, un avertissement est loggé et aucune origine cross-origin n'est autorisée.

## Bases de données

### `access` — migrée par le projet

Le schéma TypeScript vit dans `src/database/access.schema.ts`. Les migrations générées sont dans `drizzle/access/` (`.sql`, `meta/_journal.json`, snapshot). L'état appliqué est suivi dans la base, dans `drizzle.__drizzle_migrations`.

Cycle de migration :

```bash
pnpm db:generate:access   # génère un nouveau fichier SQL à partir du schéma
pnpm db:migrate:access    # applique les migrations en attente
```

Les trois fichiers de `drizzle/access/` doivent être versionnés ensemble. Ne pas réécrire l'historique : le snapshot sert de référence au diff.

`pnpm db:push:access` existe pour le développement mais contourne le journal de migrations : à éviter dès que des migrations sont appliquées.

Aucune migration n'est exécutée au démarrage de l'application. En production, `pnpm db:migrate:access` doit être lancé avant de démarrer le serveur.

### `crud` — jamais migrée

`src/database/crud.schema.ts` est une projection de la table `users` existante. La base ne doit être ni migrée, ni poussée, ni altérée (pas de `CREATE EXTENSION`, pas de création d'index).

Si la table change côté source, resynchroniser la projection avec :

```bash
pnpm db:pull:crud
```

## Scripts

| Script | Rôle |
| --- | --- |
| `pnpm start` | Démarre l'API avec `.env` |
| `pnpm start:dev` | Mode watch |
| `pnpm start:prod` | Lance `dist/main` (variables fournies par l'environnement ou `.env`) |
| `pnpm build` | Compile avec Nest CLI |
| `pnpm lint` | Oxlint avec vérification de types |
| `pnpm format` | Prettier sur `src/` et `test/` |
| `pnpm test` | Tests unitaires (Vitest, sans base réelle) |
| `pnpm test:e2e` | Tests e2e (Vitest, base mockée) |
| `pnpm db:generate:access` | Génère une migration `access` |
| `pnpm db:migrate:access` | Applique les migrations `access` |
| `pnpm db:push:access` | Aligne `access` sur le schéma sans migration (dev) |
| `pnpm db:pull:crud` | Introspecte la base `crud` |
| `pnpm seed:access` | Crée les comptes `admin` et `lecteur` |

## Authentification et rôles

L'authentification repose sur une session serveur et un cookie, sans JWT ni refresh token. Le cookie est posé par `POST /auth/login` et supprimé par `POST /auth/logout`.

Deux rôles : `admin` et `lecteur`.

- Toutes les routes exigent une session, sauf celles marquées publiques (`GET /` et `POST /auth/login`).
- Les lectures (`GET /users`, `GET /users/:npi`) sont ouvertes aux deux rôles.
- Les écritures (`POST`, `PATCH`, `DELETE` sur `/users`) sont réservées à `admin`. Un garde refuse par défaut toute route mutante sans `@Roles('admin')`.

Messages d'erreur principaux :

| Cas | Statut | Message |
| --- | --- | --- |
| Identifiants invalides | 401 | `Email ou mot de passe invalide` |
| Rôle insuffisant | 403 | `Accès refusé` |
| Écriture non déclarée | 403 | `Action non autorisée` |
| Utilisateur absent | 404 | `Aucun utilisateur ne correspond au npi <npi>` |

## Endpoints

| Méthode | Route | Accès | Description |
| --- | --- | --- | --- |
| `GET` | `/` | public | Health check simple |
| `POST` | `/auth/login` | public | Connexion, pose le cookie de session |
| `POST` | `/auth/logout` | authentifié | Déconnexion |
| `GET` | `/auth/me` | authentifié | Utilisateur de la session courante |
| `GET` | `/users` | authentifié | Liste paginée des utilisateurs |
| `GET` | `/users/:npi` | authentifié | Utilisateur par NPI (clé primaire, recherche exacte) |
| `POST` | `/users` | `admin` | Crée un utilisateur |
| `PATCH` | `/users/:npi` | `admin` | Modifie un utilisateur |
| `DELETE` | `/users/:npi` | `admin` | Supprime un utilisateur (204) |

### Format d'un utilisateur

```json
{
  "npi": 12345,
  "nom": "DOE",
  "prenom": "John",
  "numeroPiece": 987654,
  "email": "john@example.com"
}
```

`email` est omis de la réponse s'il est absent en base. Les corps `POST` et `PATCH` sont validés en mode strict (champ inconnu → 400) ; `nom` est converti en majuscules.

### Pagination

`GET /users` accepte `page` (défaut `1`, ≥ 1) et `limit` (défaut `20`, entre `1` et `100`) et renvoie toujours la même enveloppe :

```json
{
  "data": [],
  "total": 57,
  "page": 2,
  "limit": 20
}
```

Une page au-delà de la dernière renvoie `200` avec `data: []` et le `total` réel. Tout paramètre invalide ou inconnu renvoie `400`. Les résultats sont triés par `npi` pour garantir la stabilité des pages.

## CORS

Les requêtes cross-origin du front sont autorisées pour les origines listées dans `WEB_ORIGINS` (jamais `*`), avec `credentials: true` :

- `Access-Control-Allow-Origin` : l'origine exacte du front
- `Access-Control-Allow-Methods` : `GET, POST, PATCH, DELETE, OPTIONS`
- `Access-Control-Allow-Headers` : `Content-Type`

Côté front, utiliser `fetch(url, { credentials: 'include' })` (ou `withCredentials: true` avec axios) pour que le cookie de session soit envoyé.

Si le front envoie d'autres en-têtes, ils doivent être ajoutés à `allowedHeaders` dans `src/main.ts`.

## Observabilité

L'application est préconfigurée pour [NestJS Observe](https://observe.nestjs.com) via `ObserveModule` dans `src/app.module.ts`. Tant que `OBSERVE_APP_KEY` n'est pas définie, aucune télémétrie n'est envoyée.

Pour lier le projet :

```bash
npx @nestjs/observe link
```

## Structure

```
src/
  access/      comptes, sessions, rôles
  auth/        login, logout, me
  common/      RolesGuard, décorateur @Roles
  config/      schéma des variables d'environnement
  database/    schémas Drizzle (access, crud) et seed
  types/       types User et Page
  users/       controller, service, repository, schémas Zod
drizzle/
  access/      migrations SQL et journal Drizzle
test/          tests e2e
```
