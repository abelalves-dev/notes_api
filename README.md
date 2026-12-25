# Notes API

A personal notes and tasks API built with **TypeScript**, **GraphQL (Apollo Server + TypeGraphQL)**, **Express 5**, and **PostgreSQL (TypeORM)**.

Each user has their own private workspace with:

- **Users & authentication** — registration, login, TOTP-based MFA (QR code setup and verification), password recovery with MFA, HttpOnly cookie sessions with refresh-token rotation, profile update, and soft deletion.
- **Categories** — `NOTE` or `TASK` categories, reusable across notes and tasks.
- **Notes** — title, content, and many-to-many categorization.
- **Tasks** — title, description, `isDone`, priority (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), categories, and parent/child links (subtasks).

Access control combines role-based authorization (`ADMIN`, `PREMIUM`, `BASIC`) with **PostgreSQL Row Level Security (RLS)**. Every request that touches user data runs inside a transaction that sets `app.current_user_id`, and fail-closed RLS policies deny all rows when that setting is absent.

## Requirements

- Node.js (ES2022 compatible) and Yarn
- Docker and Docker Compose (or a local PostgreSQL 16 instance)
- A GraphQL client such as Apollo Sandbox, GraphiQL, or `curl` (credentials/cookies enabled)

## Dependencies

### Runtime

| Package                                                          | Purpose                                                                                       |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `@apollo/server`, `@as-integrations/express5`, `express`, `cors` | HTTP server, Apollo GraphQL integration, and CORS                                             |
| `graphql`, `type-graphql`, `graphql-scalars`, `reflect-metadata` | GraphQL schema built from TypeScript decorators                                               |
| `typeorm`, `pg`                                                  | PostgreSQL ORM, entities, transactions, and migrations                                        |
| `jsonwebtoken`, `bcrypt`, `otpauth`, `qrcode`, `cookie`          | Access/refresh/MFA-setup JWTs, password hashing, TOTP MFA, QR code generation, cookie parsing |
| `class-validator`                                                | Input validation for GraphQL arguments                                                        |
| `dotenv`, `rxjs`, `@apollo/client`                               | Environment loading, utilities, and Apollo client package                                     |

### Development

| Package                                                                                                                                   | Purpose                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `typescript`, `@typescript/native`, `ts-node`, `tsconfig-paths`                                                                           | Type checking, compilation, path aliases (`@config/*`, `@resolvers/*`, etc.) |
| `nodemon`                                                                                                                                 | Auto-reload during development                                               |
| `jest`, `ts-jest`, `@types/jest`                                                                                                          | Unit tests                                                                   |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-config-prettier`, `eslint-plugin-simple-import-sort`, `eslint-plugin-unused-imports` | Linting                                                                      |
| `prettier`, `husky`                                                                                                                       | Formatting and Git hooks                                                     |
| `@types/node`, `@types/express`, `@types/cors`, `@types/cookie`, `@types/jsonwebtoken`, `@types/pg`, `@types/bcrypt`, `@types/qrcode`     | TypeScript type definitions                                                  |

## Environment setup

1. **Install dependencies**

    ```bash
    yarn install
    ```

2. **Configure environment variables**

    Copy `.env.example` to `.env` and adjust as needed:

    ```bash
    cp .env.example .env
    ```

    | Variable                 | Default                            | Description                                                                                                    |
    | ------------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------- |
    | `NODE_ENV`               | `development`                      | Enables SQL logging and sets cookie `secure`/`sameSite` (`production` uses `secure: true`, `sameSite: "none"`) |
    | `CLIENT_ORIGIN`          | `http://localhost:3000`            | Allowed CORS origin (must match the client URL)                                                                |
    | `JWT_SECRET`             | `""`                               | Secret for access tokens and MFA setup tokens — set a strong value                                             |
    | `JWT_EXPIRES_IN`         | `1h`                               | Access token lifetime (`s`, `m`, `h`, `d`)                                                                     |
    | `JWT_REFRESH_SECRET`     | `JWT_SECRET`                       | Secret for refresh tokens                                                                                      |
    | `JWT_REFRESH_EXPIRES_IN` | `7d`                               | Refresh token lifetime                                                                                         |
    | `SALT`                   | `0`                                | bcrypt salt rounds for password hashing                                                                        |
    | `MFA_DIGITS`             | `6`                                | TOTP code length                                                                                               |
    | `MFA_PERIOD`             | `30`                               | TOTP period in seconds                                                                                         |
    | `MFA_ALGORITHM`          | `SHA1`                             | TOTP hashing algorithm                                                                                         |
    | `DB_HOST`                | `localhost`                        | PostgreSQL host                                                                                                |
    | `DB_PORT`                | `5432`                             | PostgreSQL port                                                                                                |
    | `DB_USER`                | `postgres`                         | PostgreSQL user                                                                                                |
    | `DB_PASSWORD`            | `postgres`                         | PostgreSQL password                                                                                            |
    | `DB_NAME`                | `notes_api`                        | PostgreSQL database name                                                                                       |
    | `DB_SYNCHRONIZE`         | `false` (`true` in `.env.example`) | TypeORM schema synchronization; prefer `false` and use migrations                                              |

3. **Start PostgreSQL**

    ```bash
    docker compose up -d
    ```

    This starts `postgres:16-alpine` on port `5432` with a persistent `postgres_data` volume and a healthcheck.

4. **Create the `abelalves` database role**

    Migrations grant table privileges to `abelalves` and its RLS policies target that role. Create it before running migrations (the script is idempotent and creates the role with `NOSUPERUSER NOBYPASSRLS`):

    ```bash
    docker compose exec -T db psql -U "$DB_USER" -d "$DB_NAME" < sql/create_role_abelalves.sql
    ```

    If PostgreSQL is running locally, use `psql -U "$DB_USER" -d "$DB_NAME" -f sql/create_role_abelalves.sql` instead. Note that the script also changes ownership of existing tables to `abelalves` and forces RLS; run it on a fresh database before migrations.

5. **Run migrations**

    ```bash
    yarn migration:run
    ```

    Other migration commands: `yarn migration:show`, `yarn migration:revert`, `yarn migration:create <name>`, `yarn migration:generate <path>`.

6. **Start the API**

    ```bash
    yarn start
    ```

    The GraphQL endpoint is available at **http://localhost:4000/graphql** (Apollo Sandbox opens in the browser). For a production-style build, run `yarn build` and then `node dist/App.js`.

### Scripts

| Command                                                                | Description                         |
| ---------------------------------------------------------------------- | ----------------------------------- |
| `yarn start`                                                           | Start the dev server with `nodemon` |
| `yarn build`                                                           | Compile TypeScript to `dist/`       |
| `yarn typecheck`                                                       | Run `tsc --noEmit`                  |
| `yarn test`                                                            | Run Jest unit tests                 |
| `yarn lint` / `yarn lint:fix`                                          | Check / fix ESLint issues           |
| `yarn format` / `yarn format:check`                                    | Format / verify with Prettier       |
| `yarn migration:run` / `yarn migration:revert` / `yarn migration:show` | Manage TypeORM migrations           |

## Authentication & security notes

- Sessions use **HttpOnly cookies** named `accessToken` and `refreshToken`. GraphQL clients must send credentials (e.g. `credentials: "include"`), and `CLIENT_ORIGIN` must match the client origin.
- **MFA is mandatory.** On the first successful login (`userLogin`) for an account without MFA enabled, the response contains `mfaSetup` (`qrCode`, `secret`, `setupToken` valid for 10 minutes) instead of a session. Scan the QR code, then call `userConfirmMfaSetup` with the 6-digit code and `setupToken`. Subsequent logins require `codeMfa` and return a `user` plus session cookies.
- `userForgotPassword` is unauthenticated, requires the registered `email` and a valid 6-digit MFA code, and starts a session. It returns the generic `User not authorized.` error on every failure.
- Refresh tokens are hashed in `refresh_tokens`, rotated on `refreshToken`, and revoked on `userLogout`/`userDeleteProfile`.
- Authentication mutations are protected by an **in-memory** failure limiter: 5 failures per 15 minutes per account + IP and 20 failures per 15 minutes per IP. Multiple API instances require a shared store.
- All user-scoped DB work runs inside `noteContext`, which calls `set_config('app.current_user_id', <user id>, true)` inside the transaction. RLS policies are fail-closed: without that setting, no rows are visible.
- Enums: `CategoryType` (`NOTE`, `TASK`), `TaskPriority` (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), `UserGender` (`MALE`, `FEMALE`, `OTHER`), `UserType` (`ADMIN`, `PREIMIUM` — GraphQL name mapping to `"PREMIUM"` — and `BASIC`).

## GraphQL API

Every operation is listed below with its exact signature, authorization rules, input fields, behavior, and an example. Unless stated otherwise, `ADMIN`, `PREMIUM`, and `BASIC` are the valid `UserType` values, and `@Authorized()` means any authenticated user.

### Queries

<details>
<summary><code>me: String!</code> — Greeting / smoke-test query (public)</summary>

```graphql
query Me {
    me
}
```

Returns a greeting string. Despite its description mentioning authentication, this resolver currently has no `@Authorized()` decorator, so it is public.

</details>

<details>
<summary><code>categoryQuery(input: CategoryFilterInput!): ListCategoryDTO!</code> — List categories (ADMIN, PREMIUM, BASIC)</summary>

`input: CategoryFilterInput!`

| Field          | Type           | Description                                                                           |
| -------------- | -------------- | ------------------------------------------------------------------------------------- |
| `limit`        | `Int`          | Page size, default `20`                                                               |
| `offset`       | `Int`          | Page offset, default `0`                                                              |
| `id`           | `String!`      | Optional UUID filter (schema marks it non-null, but validation treats it as optional) |
| `name`         | `String`       | Case-insensitive partial match (max 100 chars)                                        |
| `categoryType` | `CategoryType` | `NOTE` or `TASK`                                                                      |

Returns `{ categories: [CategoryDTO!]!, total: Int! }`, ordered by `name ASC`. Each `CategoryDTO` has `id`, `name`, `description`, `categoryType`, and `createdAt`. Requires `await isLogged(user)` and runs inside `noteContext`.

```graphql
query CategoryQuery($input: CategoryFilterInput!) {
    categoryQuery(input: $input) {
        total
        categories {
            id
            name
            description
            categoryType
            createdAt
        }
    }
}
```

</details>

<details>
<summary><code>noteQuery(input: NoteFilterInput!): ListNoteDTO!</code> — List notes (ADMIN, PREMIUM, BASIC)</summary>

`input: NoteFilterInput!`

| Field        | Type        | Description                                                                           |
| ------------ | ----------- | ------------------------------------------------------------------------------------- |
| `limit`      | `Int`       | Page size, default `20`                                                               |
| `offset`     | `Int`       | Page offset, default `0`                                                              |
| `id`         | `String!`   | Optional UUID filter (schema marks it non-null, but validation treats it as optional) |
| `title`      | `String`    | Case-insensitive partial match (max 255 chars)                                        |
| `categories` | `[String!]` | Unique array of category UUIDs; notes matching any of them are returned               |

Returns `{ notes: [NoteDTO!]!, total: Int! }`, ordered by `createdAt DESC`, with each note's `categories` (`id`, `name`). Requires `await isLogged(user)` and runs inside `noteContext`.

```graphql
query NoteQuery($input: NoteFilterInput!) {
    noteQuery(input: $input) {
        total
        notes {
            id
            title
            content
            createdAt
            categories {
                id
                name
            }
        }
    }
}
```

</details>

<details>
<summary><code>taskQuery(input: TaskFilterInput!): ListTaskDTO!</code> — List top-level tasks (ADMIN, PREMIUM)</summary>

`input: TaskFilterInput!`

| Field        | Type           | Description                                                                           |
| ------------ | -------------- | ------------------------------------------------------------------------------------- |
| `limit`      | `Int`          | Page size, default `20`                                                               |
| `offset`     | `Int`          | Page offset, default `0`                                                              |
| `id`         | `String!`      | Optional UUID filter (schema marks it non-null, but validation treats it as optional) |
| `isDone`     | `Boolean`      | Filter by completion status                                                           |
| `title`      | `String`       | Case-insensitive partial match (max 255 chars)                                        |
| `priority`   | `TaskPriority` | `LOW`, `MEDIUM`, `HIGH`, or `URGENT`                                                  |
| `categories` | `[String!]`    | Unique array of category UUIDs (matches tasks having at least one)                    |

Returns `{ tasks: [TaskDTO!]!, total: Int! }`, ordered by `title ASC`, with each task's `categories`. Linked subtasks are excluded by left-joining `task_links` on `link.task_two_id = task.id AND link.user_id = :userId` and requiring `link.id IS NULL`. Requires `await isLogged(user)` and runs inside `noteContext`.

```graphql
query TaskQuery($input: TaskFilterInput!) {
    taskQuery(input: $input) {
        total
        tasks {
            id
            title
            description
            isDone
            priority
            createdAt
            categories {
                id
                name
            }
        }
    }
}
```

</details>

<details>
<summary><code>taskQueryLinked(idTask: IdInput!): ListTaskDTO!</code> — List subtasks of a task (ADMIN, PREMIUM)</summary>

`idTask: IdInput!` — `{ id: UUID }`.

Returns the tasks linked as `task_two` to `idTask` (in `task_links`), as `{ tasks: [TaskDTO!]!, total: Int! }`. Categories are returned as an empty array for linked tasks. Requires `await isLogged(user)` and runs inside `noteContext`.

```graphql
query TaskQueryLinked($idTask: IdInput!) {
    taskQueryLinked(idTask: $idTask) {
        total
        tasks {
            id
            title
            isDone
            priority
        }
    }
}
```

</details>

### Mutations — Users & authentication

<details>
<summary><code>userLogin(input: UserLoginInput!): LoginResult!</code> — Login / MFA setup (public)</summary>

`input: UserLoginInput!`

| Field      | Type      | Description                                              |
| ---------- | --------- | -------------------------------------------------------- |
| `username` | `String!` | Username or email (2–255 chars)                          |
| `password` | `String!` | Max 20 chars, no spaces                                  |
| `codeMfa`  | `String`  | Optional 6-digit TOTP code; required when MFA is enabled |

Behavior:

- If the account has MFA enabled, a valid `codeMfa` starts the session (sets `accessToken` and `refreshToken` cookies) and returns `{ user: UserDTO }`.
- If MFA is not yet enabled, valid credentials return `{ mfaSetup: { qrCode, secret, setupToken } }` and store a new pending TOTP secret. No session is issued until `userConfirmMfaSetup` succeeds.
- Missing user, wrong password, or invalid MFA code increments in-memory rate-limit counters and throws `User not found.`, `User login invalid.`, or `User not authorized.` respectively.

```graphql
mutation UserLogin($input: UserLoginInput!) {
    userLogin(input: $input) {
        user {
            fullName
            username
            email
            typeUser
        }
        mfaSetup {
            qrCode
            secret
            setupToken
        }
    }
}
```

</details>

<details>
<summary><code>userConfirmMfaSetup(input: UserMfaSetupConfirmInput!): MessageDTO!</code> — Enable MFA (public)</summary>

`input: UserMfaSetupConfirmInput!`

| Field        | Type      | Description                                                             |
| ------------ | --------- | ----------------------------------------------------------------------- |
| `setupToken` | `String!` | Short-lived (10 min) JWT `purpose: "mfa-setup"` returned by `userLogin` |
| `codeMfa`    | `String!` | 6-digit TOTP code from the authenticator app                            |

Verifies the setup token and TOTP code inside `noteContext`, sets `twoFactorEnabled = true`, normalizes the secret, and returns `{ message: "MFA enabled successfully." }`. Any failure returns `User not authorized.` and counts toward the rate limit.

```graphql
mutation UserConfirmMfaSetup($input: UserMfaSetupConfirmInput!) {
    userConfirmMfaSetup(input: $input) {
        message
    }
}
```

</details>

<details>
<summary><code>userLogout: MessageDTO!</code> — Log out (any authenticated user)</summary>

Revokes the `refreshToken` cookie's token, clears both cookies, and returns `{ message: "User logged out." }`.

```graphql
mutation UserLogout {
    userLogout {
        message
    }
}
```

</details>

<details>
<summary><code>userForgotPassword(input: UserForgotPassword!): UserDTO!</code> — Recover session with MFA (public)</summary>

`input: UserForgotPassword!`

| Field     | Type      | Description             |
| --------- | --------- | ----------------------- |
| `email`   | `String!` | Registered email        |
| `codeMfa` | `String!` | Valid 6-digit TOTP code |

Requires an account with MFA enabled; on success it starts a new session (access + refresh cookies) and returns `UserDTO`. All failures (unknown email, MFA disabled, invalid code) throw the generic `User not authorized.` error and count toward the failure rate limit.

```graphql
mutation UserForgotPassword($input: UserForgotPassword!) {
    userForgotPassword(input: $input) {
        fullName
        username
        email
        typeUser
    }
}
```

</details>

<details>
<summary><code>refreshToken: UserDTO!</code> — Rotate refresh token (any authenticated user)</summary>

Rotates the `refreshToken` cookie (revoking the previous token family), loads the user inside `noteContext`, sets fresh access and refresh cookies, and returns `UserDTO`.

```graphql
mutation RefreshToken {
    refreshToken {
        fullName
        username
        email
        typeUser
    }
}
```

</details>

<details>
<summary><code>userCreate(input: UserCreateInput!): UserDTO!</code> — Register a user (public)</summary>

`input: UserCreateInput!`

| Field       | Type           | Description                                  |
| ----------- | -------------- | -------------------------------------------- |
| `fullName`  | `String!`      | Max 255 chars                                |
| `gender`    | `UserGender!`  | `MALE`, `FEMALE`, or `OTHER`                 |
| `dateBirth` | `DateTimeISO!` | ISO 8601 date string                         |
| `username`  | `String!`      | 2–32 chars, valid username format            |
| `email`     | `String!`      | Valid email, max 255 chars                   |
| `password`  | `String!`      | Max 20 chars, no spaces (stored with bcrypt) |

New accounts always receive `typeUser: BASIC` and `twoFactorEnabled: false`. Failures throw `User registering has failed.`.

```graphql
mutation UserCreate($input: UserCreateInput!) {
    userCreate(input: $input) {
        fullName
        gender
        dateBirth
        username
        email
        typeUser
    }
}
```

</details>

<details>
<summary><code>userUpdateProfile(input: UserUpdateInput!): UserDTO!</code> — Update own profile (BASIC, PREMIUM)</summary>

`input: UserUpdateInput!` — all fields optional: `fullName`, `gender`, `dateBirth`, `username`, `email`, `password` (same validation rules as `UserCreateInput`).

Updates the authenticated user inside `noteContext`, hashes the password if provided, reissues the access token cookie, and returns `UserDTO`. Failures throw `User not authorized.` or `User update has failed.`. Note: `ADMIN` is not included in this resolver's `@Authorized` roles.

```graphql
mutation UserUpdateProfile($input: UserUpdateInput!) {
    userUpdateProfile(input: $input) {
        fullName
        username
        email
    }
}
```

</details>

<details>
<summary><code>userDeleteProfile: MessageDTO!</code> — Delete own profile (any authenticated user)</summary>

Soft-deletes the authenticated user inside `noteContext`, revokes the refresh token, clears both cookies, and returns `{ message: "User deleted successfully." }`.

```graphql
mutation UserDeleteProfile {
    userDeleteProfile {
        message
    }
}
```

</details>

### Mutations — Categories

<details>
<summary><code>categoryCreate(input: CategoryCreateInput!): CategoryDTO!</code> — Create category (ADMIN, PREMIUM, BASIC)</summary>

`input: CategoryCreateInput!`

| Field          | Type            | Description                                           |
| -------------- | --------------- | ----------------------------------------------------- |
| `name`         | `String!`       | Max 100 chars; unique per user while not soft-deleted |
| `description`  | `String`        | Optional, max 255 chars                               |
| `categoryType` | `CategoryType!` | `NOTE` or `TASK`                                      |

Creates the category for `user!.id` inside `noteContext` and returns `CategoryDTO`.

```graphql
mutation CategoryCreate($input: CategoryCreateInput!) {
    categoryCreate(input: $input) {
        id
        name
        description
        categoryType
        createdAt
    }
}
```

</details>

<details>
<summary><code>categoryUpdate(idInput: IdInput!, input: CategoryUpdateInput!): CategoryDTO!</code> — Update category (ADMIN, PREMIUM, BASIC)</summary>

`idInput: IdInput!` — `{ id: UUID }`.

`input: CategoryUpdateInput!` — all optional: `name` (max 100), `description` (max 255), `categoryType` (`NOTE` or `TASK`).

Finds the user's category with `em.findOneOrFail`, applies the provided fields, saves it inside `noteContext`, and returns `CategoryDTO`.

```graphql
mutation CategoryUpdate($idInput: IdInput!, $input: CategoryUpdateInput!) {
    categoryUpdate(idInput: $idInput, input: $input) {
        id
        name
        description
        categoryType
    }
}
```

</details>

<details>
<summary><code>categoryDelete(input: IdInput!): MessageDTO!</code> — Soft-delete category (ADMIN, PREMIUM, BASIC)</summary>

`input: IdInput!` — `{ id: UUID }`.

Finds the user's category and calls `em.softRemove` inside `noteContext`, returning `{ message: "Category deleted successfully." }`.

```graphql
mutation CategoryDelete($input: IdInput!) {
    categoryDelete(input: $input) {
        message
    }
}
```

</details>

### Mutations — Notes

<details>
<summary><code>noteCreate(input: NoteCreateInput!): NoteDTO!</code> — Create note (ADMIN, PREMIUM, BASIC)</summary>

`input: NoteCreateInput!`

| Field        | Type         | Description                                           |
| ------------ | ------------ | ----------------------------------------------------- |
| `title`      | `String!`    | Max 255 chars; unique per user while not soft-deleted |
| `content`    | `String`     | Optional, max 5000 chars                              |
| `categories` | `[String!]!` | Unique array of category UUIDs (use `[]` for none)    |

Validates that every category belongs to the authenticated user (otherwise throws `Note categories invalid.`), saves the note and its `category_notes` rows inside `noteContext`, and returns `NoteDTO` including `categories: [NoteCategory!]!`.

```graphql
mutation NoteCreate($input: NoteCreateInput!) {
    noteCreate(input: $input) {
        id
        title
        content
        createdAt
        categories {
            id
            name
        }
    }
}
```

</details>

<details>
<summary><code>noteUpdate(idInput: IdInput!, input: NoteUpdateInput!): NoteDTO!</code> — Update note and its categories (ADMIN, PREMIUM, BASIC)</summary>

`idInput: IdInput!` — `{ id: UUID }`.

`input: NoteUpdateInput!`

| Field        | Type         | Description                                          |
| ------------ | ------------ | ---------------------------------------------------- |
| `title`      | `String`     | Optional, max 255 chars                              |
| `content`    | `String`     | Optional, max 5000 chars                             |
| `categories` | `[String!]!` | Full replacement list of unique owned category UUIDs |

Updates `title`/`content` when provided, validates all category IDs belong to the user (otherwise `Note categories invalid.`), removes obsolete `category_notes` links and inserts new ones inside `noteContext`, and returns the updated `NoteDTO`.

```graphql
mutation NoteUpdate($idInput: IdInput!, $input: NoteUpdateInput!) {
    noteUpdate(idInput: $idInput, input: $input) {
        id
        title
        content
        categories {
            id
            name
        }
    }
}
```

</details>

<details>
<summary><code>noteDelete(input: IdInput!): MessageDTO!</code> — Soft-delete note (ADMIN, PREMIUM, BASIC)</summary>

`input: IdInput!` — `{ id: UUID }`.

Deletes the note's `category_notes` rows and soft-removes the note inside `noteContext`, returning `{ message: "Note deleted successfully." }`.

```graphql
mutation NoteDelete($input: IdInput!) {
    noteDelete(input: $input) {
        message
    }
}
```

</details>

### Mutations — Tasks

<details>
<summary><code>taskCreate(input: TaskCreateInput!): TaskDTO!</code> — Create task (ADMIN, PREMIUM)</summary>

`input: TaskCreateInput!`

| Field         | Type            | Description                                 |
| ------------- | --------------- | ------------------------------------------- |
| `isDone`      | `Boolean!`      | Default `false`                             |
| `title`       | `String!`       | Max 255 chars                               |
| `description` | `String`        | Optional, max 512 chars                     |
| `priority`    | `TaskPriority!` | `LOW`, `MEDIUM` (default), `HIGH`, `URGENT` |
| `categories`  | `[String!]!`    | Unique array of owned category UUIDs        |

Validates ownership of all categories, saves the task and `category_tasks` links inside `noteContext`, and returns `TaskDTO`.

```graphql
mutation TaskCreate($input: TaskCreateInput!) {
    taskCreate(input: $input) {
        id
        title
        description
        isDone
        priority
        createdAt
        categories {
            id
            name
        }
    }
}
```

</details>

<details>
<summary><code>taskCreateLinked(idTask: IdInput!, input: TaskCreateInput!): TaskDTO!</code> — Create a subtask (ADMIN, PREMIUM)</summary>

`idTask: IdInput!` — `{ id: UUID }` of the existing parent task.

`input: TaskCreateInput!` — same as `taskCreate`, but `categories` must be empty (`[]`), otherwise `Task categories invalid.` is thrown.

Verifies the parent belongs to the user (`Task not found.` otherwise), creates the new task, and saves a `task_links` row with `taskOneId = parent.id` and `taskTwoId = newTask.id` inside the same `noteContext` transaction. Returns `TaskDTO` for the new subtask.

```graphql
mutation TaskCreateLinked($idTask: IdInput!, $input: TaskCreateInput!) {
    taskCreateLinked(idTask: $idTask, input: $input) {
        id
        title
        isDone
        priority
    }
}
```

</details>

<details>
<summary><code>taskUpdate(idInput: IdInput!, input: TaskUpdateInput!): TaskDTO!</code> — Update task and its categories (ADMIN, PREMIUM, BASIC)</summary>

`idInput: IdInput!` — `{ id: UUID }`.

`input: TaskUpdateInput!`

| Field         | Type           | Description                                          |
| ------------- | -------------- | ---------------------------------------------------- |
| `isDone`      | `Boolean`      | Optional completion status                           |
| `title`       | `String`       | Optional, max 255 chars                              |
| `description` | `String`       | Optional, max 512 chars                              |
| `priority`    | `TaskPriority` | Optional                                             |
| `categories`  | `[String!]!`   | Full replacement list of unique owned category UUIDs |

Updates provided scalar fields, validates all category IDs belong to the user (`Task categories invalid.` otherwise), syncs `category_tasks` links, and returns the updated `TaskDTO` inside `noteContext`.

```graphql
mutation TaskUpdate($idInput: IdInput!, $input: TaskUpdateInput!) {
    taskUpdate(idInput: $idInput, input: $input) {
        id
        title
        isDone
        priority
        categories {
            id
            name
        }
    }
}
```

</details>

<details>
<summary><code>taskDelete(input: IdInput!): MessageDTO!</code> — Soft-delete task (ADMIN, PREMIUM)</summary>

`input: IdInput!` — `{ id: UUID }`.

Deletes the task's `category_tasks` links and soft-removes the task inside `noteContext`, returning `{ message: "Task deleted successfully." }`. If the task has linked subtasks (`task_links` where `taskOneId = task.id`), it fails with `Task deleted failed because it has sub linked tasks.`, and a missing task fails with `Task not found.`.

```graphql
mutation TaskDelete($input: IdInput!) {
    taskDelete(input: $input) {
        message
    }
}
```

</details>

## License

MIT — see [LICENSE](./LICENSE).
