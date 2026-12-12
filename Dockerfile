# Build the Vite application, then serve its static output with unprivileged Nginx.
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx/nginx-unprivileged:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY deploy/nginx/default.conf.template /etc/nginx/templates/default.conf.template

ENV API_PROXY_URL=http://infinitive-backend:3001
ENV NGINX_ENVSUBST_FILTER=^API_PROXY_URL$
EXPOSE 8080
