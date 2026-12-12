FROM node:20-alpine AS base
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
RUN mkdir -p uploads/products uploads/verification && chown -R node:node /app

USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
