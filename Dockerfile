FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json ./
COPY public/ ./public/
COPY server/ ./server/
COPY drizzle/ ./drizzle/
RUN mkdir .zubaan && chown node:node .zubaan

USER node
EXPOSE 4173
CMD ["node", "server/local.mjs"]
