# Stage 1: Build the Vite application
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build with production mode so .env.production is loaded
RUN npm run build

# Stage 2: Serve the built static assets with Nginx
FROM node:22-alpine
RUN apk add --no-cache nginx
WORKDIR /app
ENV PALATA_DATA_DIR=/var/lib/palata
VOLUME /var/lib/palata
COPY --from=build /app/dist-server /app/dist-server
COPY --from=build /app/package.json /app/package.json

# Remove default nginx config


# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/http.d/default.conf

# Copy built assets from builder stage
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["sh", "-c", "node dist-server/start.js & exec nginx -g 'daemon off;'"]
