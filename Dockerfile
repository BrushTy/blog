# Stage 1: build the site with Node. Only dist/ is kept. It is plain HTML, the same for every
# CPU, so this stage runs on the builder's own platform ($BUILDPLATFORM) instead of under
# emulation, where esbuild crashes.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
RUN npm run build

# Stage 2: serve dist/ with nginx, as a non-root user on port 8080.
FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
