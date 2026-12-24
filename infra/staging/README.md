# BotNexa staging environment

This is an isolated staging template. It has not been deployed and must not be pointed at Vectra-XMD production resources.

## Requirements

- Dedicated staging VM or isolated host with Docker Engine and Compose plugin.
- Separate staging credentials, database and storage.
- DNS record such as staging.botnexa.com pointing to the staging ingress.
- TLS termination at a separately configured reverse proxy.

## First boot

1. Copy .env.example to .env and generate unique high-entropy values for every secret.
2. Keep .env out of Git and restrict access to the deployment operator.
3. Start services with docker compose -f compose.yaml up -d --build.
4. Apply the SQL migration using the staging DATABASE_URL.
5. Verify curl http://127.0.0.1:8787/health locally before exposing the service through TLS ingress.

Never expose PostgreSQL or Redis publicly. The API binds only to host loopback. Rotate the node bootstrap token after provisioning.

The current API provides account, organization, membership and deployment-request foundations. Scheduler and node execution agent are not implemented; deployment requests do not start containers.
