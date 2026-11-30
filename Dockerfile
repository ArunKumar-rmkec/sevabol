# Stage 1: build static PWA bundle
FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_BASE=/
ENV VITE_BASE=${VITE_BASE}

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN VITE_BASE=${VITE_BASE} npm run build

# Stage 2: serve static bundle on port 3000 with nginx
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
