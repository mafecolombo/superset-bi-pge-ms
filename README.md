# Superset BI — PGE MS

Apache Superset configured to connect to AWS Athena (Lakehouse PGE MS).

## Requirements

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- AWS credentials with Athena and S3 permissions
- Apple Silicon (M1/M2/M3): Docker Desktop with Rosetta 2 enabled

## Setup

### 1. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# AWS credentials
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_DEFAULT_REGION=sa-east-1

# Change the secret key to a strong random string
SUPERSET_SECRET_KEY=change_me_to_something_secret
```

### 2. Start the services

```bash
docker compose up -d
```

On first startup, the Superset container will automatically:
1. Install the Athena driver (`pyathena`) and `boto3`
2. Initialize the metadata database
3. Create the admin user (`admin` / `admin`)
4. Start the web server

> First startup takes a few minutes. Monitor progress with:
> ```bash
> docker compose logs -f superset
> ```

### 3. Access Superset

Open [http://localhost:8090](http://localhost:8090) and log in with:

- **Username:** `admin`
- **Password:** `admin`

---

## Connecting to Athena

Go to **Settings → Database Connections → + Database → Amazon Athena**.

Use the connection string for your target environment:

### Development (`dev`)

```
awsathena+rest://@athena.sa-east-1.amazonaws.com/lakehouse_pge_ms_dev_gold?s3_staging_dir=s3://lakehouse-pge-ms-dev-athena-results/&work_group=lakehouse-pge-ms-dev
```

### Test (`test`)

```
awsathena+rest://@athena.sa-east-1.amazonaws.com/lakehouse_pge_ms_test_gold?s3_staging_dir=s3://lakehouse-pge-ms-test-athena-results/&work_group=lakehouse-pge-ms-test
```

### Production (`prod`)

```
awsathena+rest://@athena.sa-east-1.amazonaws.com/lakehouse_pge_ms_prod_gold?s3_staging_dir=s3://lakehouse-pge-ms-prod-athena-results/&work_group=lakehouse-pge-ms-prod
```

> No credentials are needed in the URL — they are injected automatically from the `.env` file via the container environment.

### Connection string pattern

| Parameter | Pattern |
|---|---|
| Database/schema | `lakehouse_pge_ms_{ENV}_gold` |
| S3 staging dir | `s3://lakehouse-pge-ms-{ENV}-athena-results/` |
| Workgroup | `lakehouse-pge-ms-{ENV}` |

---

## Required AWS IAM Permissions

The AWS credentials in `.env` must have the following permissions:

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

## Useful Commands

| Command | Description |
|---|---|
| `docker compose up -d` | Start services in background |
| `docker compose down` | Stop services |
| `docker compose down -v` | Stop and wipe all data (clean slate) |
| `docker compose logs -f superset` | Follow Superset logs |
| `docker compose ps` | Check service status |

### Reset the admin password

```bash
docker exec -it superset superset fab reset-password --username admin --password admin
```

---

## Project Structure

```
.
├── docker-compose.yml      # Service definitions (Postgres + Superset)
├── superset_config.py      # Superset configuration (timeouts, feature flags)
├── .env.example            # Environment variable template
├── .env                    # Your local secrets (not committed)
└── volumes/
    └── postgres/           # Postgres data (auto-created, not committed)
```
