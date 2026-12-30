FROM node:22-alpine
WORKDIR /app
COPY app/package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY app/ ./
COPY db/sample.sql /app/sample.sql
# uid 82 = www-data in the php image, so both containers can write the shared volume
RUN mkdir -p /workspaces && chown 82:82 /workspaces
ENV NODE_ENV=production PORT=3000 WORKSPACES_DIR=/workspaces SAMPLE_SQL=/app/sample.sql
USER 82:82
EXPOSE 3000
CMD ["node", "server.js"]
