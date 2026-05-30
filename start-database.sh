#!/usr/bin/env bash
# Use this script to start docker/podman containers for local PostgreSQL and MongoDB

set -euo pipefail

if [ ! -f .env ]; then
  echo ".env file not found. Create it from .env.example first."
  exit 1
fi

# import env variables from .env
set -a
source .env
set +a

if ! [ -x "$(command -v docker)" ] && ! [ -x "$(command -v podman)" ]; then
  echo -e "Docker or Podman is not installed. Please install docker or podman and try again."
  exit 1
fi

if [ -x "$(command -v docker)" ]; then
  CONTAINER_CMD="docker"
else
  CONTAINER_CMD="podman"
fi

if ! $CONTAINER_CMD info >/dev/null 2>&1; then
  echo "$CONTAINER_CMD daemon is not running. Please start it and try again."
  exit 1
fi

check_port_available() {
  local port="$1"

  if command -v nc >/dev/null 2>&1; then
    if nc -z localhost "$port" 2>/dev/null; then
      echo "Port $port is already in use."
      exit 1
    fi
  else
    echo "Warning: netcat is not installed, cannot verify whether port $port is already in use."
  fi
}

start_or_create_container() {
  local container_name="$1"

  if [ "$($CONTAINER_CMD ps -q -f name=^/${container_name}$)" ]; then
    echo "Container '$container_name' already running"
    return 0
  fi

  if [ "$($CONTAINER_CMD ps -q -a -f name=^/${container_name}$)" ]; then
    $CONTAINER_CMD start "$container_name" >/dev/null
    echo "Existing container '$container_name' started"
    return 0
  fi

  return 1
}

parse_url() {
  local url="$1"
  node -e '
const raw = process.argv[1];
const u = new URL(raw);
const pathname = (u.pathname || "/").replace(/^\//, "");
console.log([u.protocol, u.hostname, u.port, u.username, u.password, pathname].join("|"));
' "$url"
}

if [ -z "${DATABASE_URL:-}" ] || [ -z "${MONGODB_URI:-}" ]; then
  echo "DATABASE_URL and MONGODB_URI must be set in .env"
  exit 1
fi

IFS='|' read -r PG_PROTOCOL PG_HOST PG_PORT PG_USER PG_PASSWORD PG_DB <<<"$(parse_url "$DATABASE_URL")"
PG_PORT="${PG_PORT:-5432}"
PG_USER="${PG_USER:-postgres}"
PG_PASSWORD="${PG_PASSWORD:-password}"
PG_DB="${PG_DB:-prac-round}"
PG_CONTAINER_NAME="${PG_DB}-postgres"

if [ "$PG_PROTOCOL" != "postgresql:" ] && [ "$PG_PROTOCOL" != "postgres:" ]; then
  echo "Skipping PostgreSQL container start: DATABASE_URL protocol '$PG_PROTOCOL' is not local postgres-compatible."
else
  if [ "$PG_HOST" != "localhost" ] && [ "$PG_HOST" != "127.0.0.1" ]; then
    echo "Skipping PostgreSQL container start: host is '$PG_HOST' (not localhost)."
  else
    if ! start_or_create_container "$PG_CONTAINER_NAME"; then
      check_port_available "$PG_PORT"
      $CONTAINER_CMD run -d \
        --name "$PG_CONTAINER_NAME" \
        -e POSTGRES_USER="$PG_USER" \
        -e POSTGRES_PASSWORD="$PG_PASSWORD" \
        -e POSTGRES_DB="$PG_DB" \
        -p "$PG_PORT:5432" \
        docker.io/postgres >/dev/null
      echo "Container '$PG_CONTAINER_NAME' created"
    fi
  fi
fi

IFS='|' read -r MONGO_PROTOCOL MONGO_HOST MONGO_PORT MONGO_USER MONGO_PASSWORD MONGO_DB <<<"$(parse_url "$MONGODB_URI")"
MONGO_PORT="${MONGO_PORT:-27017}"
MONGO_DB="${MONGO_DB:-${MONGODB_DB_NAME:-prac-round}}"
MONGO_CONTAINER_NAME="${MONGO_DB}-mongo"

if [ "$MONGO_PROTOCOL" != "mongodb:" ]; then
  echo "Skipping MongoDB container start: MONGODB_URI protocol '$MONGO_PROTOCOL' is not supported for local container bootstrapping."
else
  if [ "$MONGO_HOST" != "localhost" ] && [ "$MONGO_HOST" != "127.0.0.1" ]; then
    echo "Skipping MongoDB container start: host is '$MONGO_HOST' (not localhost)."
  else
    if ! start_or_create_container "$MONGO_CONTAINER_NAME"; then
      check_port_available "$MONGO_PORT"

      if [ -n "$MONGO_USER" ] && [ -n "$MONGO_PASSWORD" ]; then
        $CONTAINER_CMD run -d \
          --name "$MONGO_CONTAINER_NAME" \
          -e MONGO_INITDB_ROOT_USERNAME="$MONGO_USER" \
          -e MONGO_INITDB_ROOT_PASSWORD="$MONGO_PASSWORD" \
          -p "$MONGO_PORT:27017" \
          docker.io/mongo >/dev/null
      else
        $CONTAINER_CMD run -d \
          --name "$MONGO_CONTAINER_NAME" \
          -p "$MONGO_PORT:27017" \
          docker.io/mongo >/dev/null
      fi

      echo "Container '$MONGO_CONTAINER_NAME' created"
    fi
  fi
fi

echo "Done."
