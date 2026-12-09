FROM node:22-alpine

WORKDIR /app

# Copy application source
COPY package.json server.js api.js data.js script.js admin.js member.js sw.js manifest.json icon.svg ./
COPY index.html admin-dashboard.html member-dashboard.html style.css dashboard.css ./
COPY vendor ./vendor
COPY src ./src

# Prepare persistent directories
RUN mkdir -p /app/data /app/uploads && chown -R node:node /app

USER node

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080
ENV DB_PATH=/app/data/support_desk.db
ENV UPLOAD_DIR=/app/uploads

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
