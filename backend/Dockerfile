FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY server.mjs ./
COPY scripts ./scripts
USER node
EXPOSE 3001
CMD ["node", "server.mjs"]
