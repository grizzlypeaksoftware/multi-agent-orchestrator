# Chapter 12: Docker Container for the Orchestrator
#
# Build:  docker build -t multi-agent-orchestrator .
# Run:    docker run -p 3000:3000 --env-file .env multi-agent-orchestrator

FROM node:20-slim

WORKDIR /app

# Copy package files first (layer caching)
COPY package.json package-lock.json* ./
RUN npm ci --production

# Copy application code
COPY . .

# Non-root user for security
RUN addgroup --system app && adduser --system --ingroup app app
USER app

# Health check
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/healthz').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

EXPOSE 3000

CMD ["node", "server.js"]
