# BotNexa staging environment

This is an isolated staging template. It is not deployed and must not be pointed at Vectra-XMD production resources.

## Provisioning requirements

- A dedicated staging VM or isolated host, separate database and credentials.
- Docker Engine and Compose plugin.
- A DNS record such as `staging.botnexa.com` pointing to the staging ingress.
- TLS termination at a separately configured reverse proxy.

## First boot

1. Copy `.env.example` to `.env` and generate unique high-entropy values for every secret.
2. Keep `.env` out of Git and restrict it to the deployment operator.
3. Build the API image and start services with `docker compose -f compose.yaml up -d --build`.
4. Apply the SQL migration using the dedicated staging DATABASE_URL.
5. Verify `curl http://127.0.0.1:8787/health` locally before exposing the service through TLS ingress.

Do not expose PostgreSQL or Redis publicly. The API binds only to loopback on the host. The bootstrap token is for controlled node registration only and must be rotated after provisioning.

The current API provides account, organization, membership, and deployment-request foundations. The scheduler and node execution agent are not yet implemented; deployment requests are recorded but do not start containers.
