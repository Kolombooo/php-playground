FROM mysql:8.4
COPY db/sample.sql /opt/playground/sample.sql
COPY mysql/init-slots.sh /docker-entrypoint-initdb.d/10-slots.sh
RUN chmod 755 /docker-entrypoint-initdb.d/10-slots.sh
