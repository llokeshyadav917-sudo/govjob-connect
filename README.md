# JobSetu

### Your Bridge to Government Careers

JobSetu is a government recruitment notification and application guidance platform for Telangana and Andhra Pradesh. Job information is intended to be verified against official recruitment notices; applicants should always confirm requirements and deadlines with the recruiting authority.

## Technology

- React and Vite client in `client/`
- Node.js and Express REST API in `server/`
- MongoDB through Mongoose

## Prerequisites

- Node.js 20.19.0 or newer
- npm
- MongoDB available locally or through an authorized deployment

## Local development

1. Install workspace dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set a private `JWT_SECRET` with at least 32 characters and the correct MongoDB connection string.
3. Start MongoDB.
4. In separate terminals, run `npm run dev:server` and `npm run dev:client` from the repository root.
5. Open the Vite URL printed by the client. The client proxies `/api` requests to the local API.

The API listens on port 4000 by default. Liveness and readiness checks are available at `/api/v1/health/live` and `/api/v1/health/ready`. Readiness returns unavailable until MongoDB is connected.

## Checks

- `npm test` runs the API health and error-response tests.
- `npm run build` creates the production client bundle in `client/dist/`.

Sensitive configuration belongs in environment variables, never in source control. Do not publish recruitment details until they have been checked against an official source.
