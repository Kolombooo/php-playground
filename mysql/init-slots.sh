#!/bin/bash
# Runs once, on first start of an empty data volume.
# Creates slot_1..slot_50 databases, one restricted user per slot, loads sample data.
set -euo pipefail
: "${SLOT_SECRET:?SLOT_SECRET must be set}"
export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"

for n in $(seq 1 50); do
  # Must match dbPassword() in app/server.js
  pw=$(printf '%s' "${SLOT_SECRET}:student_${n}" | sha256sum | cut -c1-32)
  mysql -uroot <<SQL
CREATE DATABASE \`slot_${n}\` CHARACTER SET utf8mb4;
CREATE USER 'student_${n}'@'%' IDENTIFIED BY '${pw}' WITH MAX_USER_CONNECTIONS 5;
GRANT ALL PRIVILEGES ON \`slot_${n}\`.* TO 'student_${n}'@'%';
SQL
  mysql -uroot "slot_${n}" < /opt/playground/sample.sql
done
echo "Created 50 student databases."
