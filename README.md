# BI Portal — PGE-MS

BI platform for the Procuradoria-Geral do Estado de Mato Grosso do Sul, built on top of Apache Superset and AWS Athena.

## What's in this repo

| Component | Description |
|---|---|
| **Portal** (`app/`) | React web application — the user-facing BI portal with custom navigation and branding |
| **Superset** | Apache Superset — BI backend for building charts, dashboards, and running SQL queries |
| **Athena** | AWS Athena — data source connected to the Lakehouse PGE-MS on S3 |
| **Postgres** | Internal metadata database used by Superset |

### How it works

```
User → Portal (localhost:5173)
         │
         │  Superset Embedded SDK (iframe)
         ▼
       Superset (localhost:8090)
         │
         │  SQLAlchemy + pyathena
         ▼
       AWS Athena → S3 Lakehouse (lakehouse-pge-ms-{env})
```

The portal embeds Superset dashboards inside a custom shell (sidebar, navigation, branding). Charts and data stay in Superset — the portal only provides the UX layer.

---

## Requirements

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- AWS credentials (IAM user or role) with Athena and S3 permissions
- Apple Silicon (M1/M2/M3): Docker Desktop with Rosetta 2 enabled

---

## Setup

### 1. Configure environment variables

```bash
# Superset + AWS credentials
cp .env.example .env

# Portal dashboard UUIDs (fill in after creating dashboards in Superset)
cp app/.env.example app/.env
```

Edit `.env` with your real values:

```env
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_DEFAULT_REGION=sa-east-1
SUPERSET_SECRET_KEY=change_me_to_a_random_string
```

### 2. Start all services

```bash
docker compose up -d
```

On first startup (~5 min), Superset will automatically install the Athena driver, initialize the database, and create the admin user.

Monitor progress:

```bash
docker compose logs -f superset   # wait for "Running on http://..."
docker compose logs -f portal     # wait for "VITE ready in..."
```

### 3. Access the apps

| App | URL | Credentials |
|---|---|---|
| **Portal** | http://localhost:5173 | — |
| **Superset** | http://localhost:8090 | `admin` / `admin` |

---

## Connecting Superset to Athena

In Superset: **Settings → Database Connections → + Database → Amazon Athena**

Use the connection string for your target environment:

| Environment | Connection string |
|---|---|
| **dev** | `awsathena+rest://@athena.sa-east-1.amazonaws.com/lakehouse_pge_ms_dev_gold?s3_staging_dir=s3://lakehouse-pge-ms-dev-athena-results/&work_group=lakehouse-pge-ms-dev` |
| **test** | `awsathena+rest://@athena.sa-east-1.amazonaws.com/lakehouse_pge_ms_test_gold?s3_staging_dir=s3://lakehouse-pge-ms-test-athena-results/&work_group=lakehouse-pge-ms-test` |
| **prod** | `awsathena+rest://@athena.sa-east-1.amazonaws.com/lakehouse_pge_ms_prod_gold?s3_staging_dir=s3://lakehouse-pge-ms-prod-athena-results/&work_group=lakehouse-pge-ms-prod` |

> AWS credentials are injected automatically from `.env` — no credentials needed in the URL.

---

## Embedding a dashboard in the portal

1. In Superset, build and **publish** a dashboard (toggle from Draft → Published)
2. Open the dashboard → **⋮ → Embed dashboard → Enable embedding** → copy the UUID
3. Add the UUID to `app/.env`:
   ```env
   VITE_DASHBOARD_OVERVIEW_ID=paste-uuid-here
   ```
4. Restart the portal: `docker compose restart portal`
5. Open http://localhost:5173 — the dashboard appears embedded in the portal

---

## Required AWS IAM Permissions

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "athena:StartQueryExecution",
        "athena:GetQueryExecution",
        "athena:GetQueryResults",
        "athena:StopQueryExecution",
        "athena:GetWorkGroup",
        "athena:ListWorkGroups"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "glue:GetDatabases",
        "glue:GetDatabase",
        "glue:GetTables",
        "glue:GetTable",
        "glue:GetPartitions"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetBucketLocation",
        "s3:GetObject",
        "s3:ListBucket",
        "s3:PutObject",
        "s3:AbortMultipartUpload",
        "s3:ListMultipartUploadParts"
      ],
      "Resource": [
        "arn:aws:s3:::lakehouse-pge-ms-*-athena-results",
        "arn:aws:s3:::lakehouse-pge-ms-*-athena-results/*"
      ]
    }
  ]
}
```

Alternatively, attach the AWS managed policy **`AmazonAthenaFullAccess`**.

---

## Project structure

```
.
├── docker-compose.yml       # All three services: postgres, superset, portal
├── superset_config.py       # Superset config: embedded mode, CSRF, CORS, Athena timeouts
├── .env.example             # Template for Superset + AWS secrets
│
├── app/                     # Portal (React + Node token server)
│   ├── server/index.ts      # Express server: generates Superset guest tokens
│   ├── src/                 # React application source
│   └── .env.example         # Template for dashboard UUIDs
│
└── volumes/postgres/        # Postgres data (auto-created, not committed)
```

For a detailed guide on developing and extending the portal, see [DEVELOPMENT.md](./DEVELOPMENT.md).

---

## Useful commands

```bash
docker compose up -d                   # Start all services
docker compose down                    # Stop all services
docker compose down -v                 # Stop and wipe all data (clean slate)
docker compose restart superset        # Apply superset_config.py changes
docker compose restart portal          # Apply app/.env or code changes
docker compose logs -f superset        # Follow Superset logs
docker compose logs -f portal          # Follow portal logs
docker compose ps                      # Check service status

# Reset Superset admin password
docker exec -it superset superset fab reset-password --username admin --password admin
```
