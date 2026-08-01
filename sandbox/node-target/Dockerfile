FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
RUN npm install undici@6 --no-save
COPY tsconfig.json ./
COPY client ./client
COPY servers ./servers
COPY sandbox/node-target/proxy-preload.mjs ./proxy-preload.mjs
