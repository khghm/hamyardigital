# HAMYAR Digital Atelier — production image (Railway free plan, volume mounted at /var/data)
FROM node:22-bookworm-slim

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# Prisma needs OpenSSL on slim images; ca-certificates for outbound HTTPS during build.
RUN apt-get update -y \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
# NODE_ENV is not production yet, and --include=dev keeps prisma/tsx available for db push/seed at boot.
RUN npm ci --include=dev

COPY . .

# Temporary build-time database so schema-push and any static prerender never touch /var/data.
ENV DATABASE_URL="file:/tmp/build.db"
RUN npx prisma generate && npx prisma db push --skip-generate && npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# First boot (or schema change): apply schema on the persistent volume, seed, ensure the real admin exists.
# Later boots (wake from sleep): only ensure the admin exists, then serve.
CMD ["sh", "docker-entrypoint.sh"]
