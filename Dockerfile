FROM node:20-alpine AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client ./
RUN npm run build

FROM node:20-alpine AS server
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server ./
COPY --from=client /app/client/dist ./client/dist
ENV NODE_ENV=production PORT=4000
EXPOSE 4000
CMD ["node", "src/index.js"]
