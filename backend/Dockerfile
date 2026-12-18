FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma.config.ts ./
COPY prisma ./prisma
COPY tsconfig*.json nest-cli.json ./
COPY src ./src

# Generate Prisma 7 client (dummy URL only used at build time for config validation)
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx --no-install prisma generate

# Build NestJS
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3001

# Apply migrations, ensure lenders A/B/C are seeded, then start server
CMD ["sh", "-c", "npx --no-install prisma migrate deploy && npx --no-install prisma db seed && npm run start:prod"]