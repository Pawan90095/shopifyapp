FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY web/package*.json ./web/

# Install all dependencies (including devDependencies for build)
RUN npm install
RUN cd web && npm install

# Copy source code
COPY . .

# Build frontend
RUN cd web && npm run build

# Create logs directory
RUN mkdir -p logs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) }).on('error', () => process.exit(1))"

# Start application
CMD ["npm", "start"]

# Labels for metadata
LABEL maintainer="Refund Guard Team <support@refundguard.com>"
LABEL version="1.0.0"
LABEL description="Automated refund management with fraud detection for Shopify stores"