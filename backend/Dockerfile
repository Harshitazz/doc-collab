FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
ENV NODE_ENV=production
RUN mkdir -p /app/backups
EXPOSE 3001
CMD ["node", "server/index.js"]