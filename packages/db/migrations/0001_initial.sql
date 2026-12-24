CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE,
 password_hash text NOT NULL, display_name text NOT NULL, status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS organizations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, slug text NOT NULL UNIQUE,
 created_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS memberships (
 organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role text NOT NULL CHECK (role IN ('owner','admin','operator','billing','viewer')),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (organization_id,user_id)
);
CREATE INDEX IF NOT EXISTS memberships_user_idx ON memberships(user_id);
CREATE TABLE IF NOT EXISTS hosting_nodes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, region text NOT NULL,
 agent_token_hash text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ready','draining','offline')),
 capacity_cpu integer NOT NULL CHECK (capacity_cpu > 0), capacity_memory_mb integer NOT NULL CHECK (capacity_memory_mb > 0),
 allocated_cpu integer NOT NULL DEFAULT 0 CHECK (allocated_cpu >= 0), allocated_memory_mb integer NOT NULL DEFAULT 0 CHECK (allocated_memory_mb >= 0),
 last_heartbeat_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS deployments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id),
 requested_by uuid NOT NULL REFERENCES users(id), bot_slug text NOT NULL, status text NOT NULL DEFAULT 'pending'
 CHECK (status IN ('pending','queued','provisioning','awaiting_whatsapp','running','stopped','suspended','failed','recovering','expired')),
 node_id uuid REFERENCES hosting_nodes(id), cpu_units integer NOT NULL DEFAULT 1 CHECK (cpu_units > 0),
 memory_mb integer NOT NULL DEFAULT 256 CHECK (memory_mb >= 128), idempotency_key text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (organization_id,idempotency_key)
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id bigserial PRIMARY KEY, actor_user_id uuid REFERENCES users(id), organization_id uuid REFERENCES organizations(id),
 action text NOT NULL, resource_type text NOT NULL, resource_id text, metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
