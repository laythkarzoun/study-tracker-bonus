FROM node:26.15.1-bookworm-slim
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .
ENV NODE_ENV=production
USER node
CMD ["node", "server.js"]
