# JobSetu

### Your Bridge to Government Careers

# JobSetu

### Your Bridge to Government Careers

JobSetu is a full-stack government recruitment notification and application guidance platform for Telangana and Andhra Pradesh. It brings public job listings, job details, eligibility information, official source links, saved jobs, and alert preferences into one React application backed by a REST API.

All job records must be checked against the official recruitment notification or an authorized official website before publication. This project does not independently verify government announcements and must not be treated as an official government service.

## Problem Statement

Government job seekers often need to search across many recruitment websites and portals to discover vacancies, compare qualifications and age limits, calculate deadlines, gather required documents, and learn how to apply.

JobSetu addresses this by providing a searchable interface for verified notification records and maintaining user preferences and saved opportunities in one place.

## Main Features

### Public Job Discovery

- Browse published government job notifications.
- Filter jobs by keyword, state, and deadline status.
- View Telangana and Andhra Pradesh jobs.
- Open complete job details and official notification/application links.
- Read eligibility, qualification, age, salary, fee, selection, date, and guidance fields where available.
- Use loading, error, and empty states for public API requests.

### User Workflows

- Register as a regular `user`.
- Log in and refresh an authenticated session.
- Log out and revoke the refresh session.
- View a personal dashboard.
- Save and remove eligible published jobs.
- Configure alert preferences for new jobs, deadlines, and states.

### Admin Workflows

- Create, edit, verify, publish, reject, and archive job records through protected admin APIs.
- Review jobs grouped by draft, pending-review, published, rejected, and expired status.
- Create draft records in the admin interface.
- Review source and import-run information through the supported admin API.
- Maintain an audit trail for job management actions.

### Authentication and Security

- `bcryptjs` password hashing.
- JWT access tokens and HTTP-only refresh cookies.
- Regular public registration with role forced to `user`.
- CLI-only first-administrator bootstrap.
- Bearer-token authentication and admin role authorization.
- Helmet security headers, CORS controls, rate limiting, validation, request IDs, and standardized JSON errors.

### Import Framework

The backend contains an approved HTTPS JSON-feed adapter and source/import models. A source check validates HTTPS host configuration, fetches configured records, creates deduplicated pending-review records, and records import runs.

No live Telangana or Andhra Pradesh government feed is configured in the repository, and the project should not be described as providing real-time government feeds until a verified official source and approved access method are available.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React.js, Vite, React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, HTTP-only refresh cookies, bcryptjs |
| Validation | Zod |
| Security | Helmet, CORS, express-rate-limit |
| Testing | Node.js native test runner, Supertest |

## Project Architecture

The backend uses an Express route/service/model structure with the following important areas:

```text
client/
  index.html
  src/
    app/
      App.jsx
    components/
    features/
      admin/
      auth/
      jobs/
      pages/
    lib/
    main.jsx
    styles.css

server/
  scripts/
    create-first-admin.js
  src/
    config/
    integrations/
    middleware/
    modules/
      admin/
      alerts/
      auth/
      imports/
      jobs/
      saved-jobs/
      sources/
      users/
    shared/
    app.js
    server.js
    worker.js
  test/

README.md
package.json
```

- `client/src/app/App.jsx` contains the React Router layout and route definitions.
- `client/src/features/` contains feature-oriented authentication, job, page, and admin components.
- `server/src/app.js` assembles Express middleware and mounts REST route modules.
- `server/src/modules/` contains domain routes, validation, services, and Mongoose models.
- `server/src/integrations/` contains source adapters and import processing.
- `server/src/shared/` contains database and error handling.
- `server/src/worker.js` runs the alert queue and notification delivery cycle.

## Windows Installation and Setup

### Prerequisites

Make sure you have the following installed:

- Windows 10 or later.
- Node.js 20.19.0 or newer.
- npm.
- MongoDB running locally or a MongoDB deployment with authorized access.
- Git, if cloning the repository.

### Installation Steps

**1. Clone the repository**

```powershell
git clone https://github.com/llokeshyadav917-sudo/govjob-connect.git
cd govjob-connect
```

**2. Install dependencies**

Run PowerShell or Command Prompt from the repository root:

```powershell
npm install
```

The repository uses npm workspaces for the client and server.

**3. Configure environment variables**

Copy the example environment file:

```powershell
Copy-Item server\.env.example server\.env
```

Update `server/.env` as required:

```dotenv
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/govjob_connect
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
```

Environment variable descriptions:

- `NODE_ENV`: Use `development` locally.
- `PORT`: Express API port.
- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: A private random secret of at least 32 characters.
- `CLIENT_ORIGIN`: Allowed browser origin. Separate multiple origins with commas.

**Never commit `server/.env`, JWT secrets, database credentials, API keys, or passwords.**

**4. Start MongoDB**

Ensure the local MongoDB service or deployment is available and accepts the configured connection.

**5. Start the backend**

From the repository root:

```powershell
npm run dev:server
```

The API listens on `http://localhost:4000` by default.

**6. Start the frontend**

Open a second terminal at the repository root:

```powershell
npm run dev:client
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

The Vite development server proxies `/api` requests to the Express API.

**7. Start the optional alert worker**

```powershell
npm run worker --workspace server
```

## First Administrator Bootstrap

Create the first administrator locally using the CLI. Public registration cannot create administrator accounts, and there is no public HTTP endpoint for administrator creation.

From the repository root, run:

```powershell
npm run create-first-admin
```

The CLI reads configuration from `server/.env`, requires an interactive terminal, and prompts for the administrator email and password.

Password input is hidden. The command never prints the password or password hash and refuses to create another administrator if one already exists. Database connections close after success or failure.

Never expose or share passwords or other secrets, including in shell history or logs. Create or execute this command only when an administrator account is intentionally needed.

## API Overview

The Express API is mounted under `/api/v1`.

### Health

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/health/live` | Non-sensitive liveness status |
| GET | `/api/v1/health/ready` | MongoDB readiness status |

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/register` | Public regular-user registration |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/refresh` | Refresh the access token |
| POST | `/api/v1/auth/logout` | Revoke the refresh session |
| GET | `/api/v1/auth/me` | Authenticated user profile |
| PATCH | `/api/v1/auth/me` | Update the authenticated profile |

### Public Jobs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/jobs/facets` | Available job facets |
| GET | `/api/v1/jobs` | Search and list published jobs |
| GET | `/api/v1/jobs/:jobId` | Public job details |

### Authenticated User Features

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/users/me/saved-jobs` | List saved jobs |
| PUT | `/api/v1/users/me/saved-jobs/:jobId` | Save a job |
| DELETE | `/api/v1/users/me/saved-jobs/:jobId` | Remove a saved job |
| GET | `/api/v1/users/me/alert-preferences/me` | Read alert preferences |
| PUT | `/api/v1/users/me/alert-preferences/me` | Update alert preferences |

### Protected Admin APIs

All admin routes require an authenticated JWT with the admin role.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/admin/jobs` | List jobs by publication status |
| POST | `/api/v1/admin/jobs` | Create a draft job |
| PATCH | `/api/v1/admin/jobs/:jobId` | Update a job |
| DELETE | `/api/v1/admin/jobs/:jobId` | Archive a job |
| POST | `/api/v1/admin/jobs/:jobId/verify` | Mark a job verified |
| POST | `/api/v1/admin/jobs/:jobId/publish` | Publish a verified job |
| POST | `/api/v1/admin/jobs/:jobId/reject` | Reject a job |
| GET | `/api/v1/admin/sources` | List configured import sources |
| PATCH | `/api/v1/admin/sources/:sourceId` | Update a source |
| GET | `/api/v1/admin/import-runs` | List import runs |
| POST | `/api/v1/admin/sources/:sourceId/check` | Run an approved source check |

API validation failures and application errors use the standardized JSON error envelope with request IDs.

## Development Commands

Run commands from the repository root unless noted otherwise.

| Task | Command |
|---|---|
| Install all workspace dependencies | `npm install` |
| Start the backend in watch mode | `npm run dev:server` |
| Start the frontend Vite server | `npm run dev:client` |
| Start the Express server once | `npm start --workspace server` |
| Start the alert worker | `npm run worker --workspace server` |
| Run backend tests | `npm test` |
| Run a production client build | `npm run build` |
| Create the first administrator | `npm run create-first-admin` |

## Testing and Verification

The backend test suite was run with `npm.cmd test --workspace server` and passed 25 tests, including admin authorization, public registration role protection, first-admin bootstrap rules, authentication, validation, import behavior, saved jobs, alert preferences, health endpoints, and security headers.

The frontend was verified with `npm.cmd run build --workspace client`; Vite transformed 53 modules and created `client/dist/`.

Additional verification performed:

- Backend health and request error envelopes.
- Public job filtering and bounded pagination.
- CLI bootstrap validation and public role protection.
- Secure Mongoose partial unique index for the first administrator.
- React/Vite route and module entry-point inspection.

## Code0 Development Experience

Code0 was used as an AI-assisted development tool for the following actual activities:

1. **Dependency and build remediation:** Reviewed upgrade impacts, guided Mongoose/Zod dependency updates, and helped adjust validation for the installed Zod API.
2. **Security implementation:** Assisted in locating existing authentication code and implementing the CLI-only first-administrator bootstrap with role and database protections.
3. **Failure diagnosis:** Traced a public-registration test failure to refresh-session model injection and identified the incorrect session-model path used during token issuance.
4. **Frontend runtime debugging:** Inspected Vite entry points, route configuration, React imports, and JSX transform settings; independently verified the resulting client build.
5. **Feature and documentation preparation:** Inspected existing admin job APIs and models before adding Add New Job support and prepared this README from the actual source and test surface.

Code0 suggestions and generated changes were checked against the repository. Independent verification included source inspection, backend tests, client builds, Git status/diff review, and direct package/script checks.

Code0 did not execute the first-admin CLI or create an account.

## Known Limitations

- No official Telangana or Andhra Pradesh public feed is configured in the repository, so there is no guaranteed real-time government notification import.
- Imported records remain unverified until an authorized administrator reviews official source evidence.
- The alert worker provides queue and delivery processing; production email-provider credentials and delivery infrastructure are deployment-specific.
- Application links and official notification URLs depend on data populated and verified by administrators or approved imports.
- The browser/admin route and "Add New Job" visibility require final runtime confirmation in the target browser session.
- Automated tests cover backend behavior and models; they do not replace manual verification of official recruitment notices or browser-level end-to-end testing.

## Screenshots and Demo

No hosted demo URL or verified screenshots are included in this repository documentation.

Suggested submission placeholders:

- Screenshot: Public job search and filters.
- Screenshot: Job details and official-source links.
- Screenshot: Regular user dashboard.
- Screenshot: Admin dashboard and job review.
- Demo video: Add hosted demo link here.

Replace placeholders only with screenshots or media captured from the final working application.
