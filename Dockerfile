FROM node:22-alpine AS development

RUN apk add --no-cache git \
  && git config --global --add safe.directory /app
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

FROM development AS build

ARG VITE_RELEASE_COMMIT
ARG VITE_RELEASE_DATE
COPY index.html tsconfig.json vite.config.js ./
COPY src ./src
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
