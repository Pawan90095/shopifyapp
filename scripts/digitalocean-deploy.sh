# DigitalOcean Deployment Script
#!/bin/bash

# Refund Guard SaaS - DigitalOcean Deployment Script
# This script deploys your SaaS application to DigitalOcean App Platform

echo "🚀 Starting DigitalOcean deployment for Refund Guard SaaS..."

# Check if doctl is installed
if ! command -v doctl &> /dev/null; then
    echo "❌ DigitalOcean CLI (doctl) not found. Installing..."
    
    # Install doctl
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        curl -sL https://github.com/digitalocean/doctl/releases/latest/download/doctl-$(curl -s https://api.github.com/repos/digitalocean/doctl/releases/latest | grep 'tag_name' | cut -d'"' -f4 | sed 's/v//')-linux-amd64.tar.gz | tar -xzv
        sudo mv doctl /usr/local/bin
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        brew install doctl
    else
        echo "Please install doctl manually: https://docs.digitalocean.com/reference/doctl/how-to/install/"
        exit 1
    fi
fi

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Welcome message
echo -e "${BLUE}╔══════════════════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║${NC}                          ${GREEN}Refund Guard SaaS - DigitalOcean Deployment${NC}                            ${BLUE}║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if Git is initialized
if [ ! -d ".git" ]; then
    print_status "Initializing Git repository..."
    git init
    git add .
    git commit -m "Initial commit for DigitalOcean deployment"
    print_success "Git repository initialized"
fi

# Check if GitHub remote exists
if ! git remote get-url origin >/dev/null 2>&1; then
    print_warning "No GitHub remote found. You'll need to push to GitHub first."
    echo "Steps:"
    echo "1. Create a new GitHub repository"
    echo "2. git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git"
    echo "3. git push -u origin main"
    echo ""
    read -p "Press Enter after pushing to GitHub..."
fi

# Get GitHub repository URL
GITHUB_REPO=$(git remote get-url origin | sed 's/\.git$//' | sed 's/https:\/\/github.com\///')
print_status "GitHub repository: $GITHUB_REPO"

# Check if doctl is authenticated
if ! doctl account get >/dev/null 2>&1; then
    print_error "DigitalOcean CLI not authenticated. Please run: doctl auth init"
    echo "Get your API token from: https://cloud.digitalocean.com/account/api/tokens"
    exit 1
fi

# Create app directory
mkdir -p .do

# Update app.yaml with GitHub repo
print_status "Configuring DigitalOcean app..."
sed -i "s|YOUR_GITHUB_USERNAME/YOUR_REPO|$GITHUB_REPO|g" .do/app.yaml

# Create environment variables file
cat > .do/.env << 'EOF'
# DigitalOcean App Platform Environment Variables
# Copy these to your DigitalOcean App Platform settings

# Application
NODE_ENV=production
PORT=3000
HOST=https://your-app-name.ondigitalocean.app
FRONTEND_URL=https://your-app-name.ondigitalocean.app

# Security
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-here
BCRYPT_ROUNDS=12

# Database (will be provided by DigitalOcean)
MONGODB_URI=${db.DATABASE_URL}
REDIS_URL=${redis.REDIS_URL}

# Shopify (get from Shopify Partners)
SHOPIFY_API_KEY=your_shopify_api_key_here
SHOPIFY_API_SECRET=your_shopify_api_secret_here
SHOPIFY_SCOPES=read_orders,write_orders,read_customers,write_customers,read_products,write_products

# Stripe (for billing)
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Monitoring
LOG_LEVEL=info
SENTRY_DSN=your-sentry-dsn-here
EOF

print_success "Environment template created at .do/.env"

# Create deployment script
cat > deploy.sh << 'EOF'
#!/bin/bash
# DigitalOcean deployment script

echo "🚀 Deploying to DigitalOcean App Platform..."

# Create app on DigitalOcean
echo "Creating DigitalOcean app..."
doctl apps create --spec .do/app.yaml

# Get app ID
APP_ID=$(doctl apps list --format ID,Spec.Name | grep refund-guard-saas | awk '{print $1}')

if [ -n "$APP_ID" ]; then
    echo "✅ App created successfully!"
    echo "🌐 Your app will be available at: https://your-app-name.ondigitalocean.app"
    echo ""
    echo "Next steps:"
    echo "1. Set up your environment variables in DigitalOcean dashboard"
    echo "2. Configure your custom domain (optional)"
    echo "3. Set up Stripe webhooks"
    echo "4. Submit to Shopify App Store"
else
    echo "❌ App creation failed. Check the error above."
fi
EOF

chmod +x deploy.sh

# Create setup instructions
cat > .do/SETUP_INSTRUCTIONS.md << 'EOF'
# DigitalOcean Setup Instructions

## Prerequisites
1. DigitalOcean account
2. GitHub account with your code
3. Stripe account (for billing)
4. Shopify Partner account

## Quick Setup (5 minutes)

### 1. Install DigitalOcean CLI
```bash
# macOS
brew install doctl

# Linux
curl -sL https://github.com/digitalocean/doctl/releases/latest/download/doctl-$(curl -s https://api.github.com/repos/digitalocean/doctl/releases/latest | grep 'tag_name' | cut -d'"' -f4 | sed 's/v//')-linux-amd64.tar.gz | tar -xzv
sudo mv doctl /usr/local/bin

# Authenticate
doctl auth init
```

### 2. Configure Environment Variables
1. Copy `.do/.env` to your DigitalOcean App Platform
2. Replace placeholder values with your actual keys
3. Get API keys from:
   - Shopify Partners: https://partners.shopify.com
   - Stripe: https://dashboard.stripe.com/apikeys

### 3. Deploy
```bash
./deploy.sh
```

### 4. Configure Custom Domain (Optional)
1. Add your domain in DigitalOcean App Platform
2. Update DNS records to point to DigitalOcean
3. SSL certificate will be auto-provisioned

### 5. Set up Webhooks
- Stripe webhook: `https://your-app.com/api/webhooks/stripe`
- Shopify webhook: `https://your-app.com/api/webhooks/shopify`

## Estimated Costs
- **Basic Plan**: $5-12/month (perfect for starting)
- **Professional Plan**: $12-25/month (recommended for growth)
- **Database**: $15/month (managed MongoDB)
- **Redis**: $15/month (managed Redis)

Total: **$35-67/month** for a production-ready SaaS!

## Support
Need help? Contact: support@refundguard.com
EOF

print_success "Setup instructions created at .do/SETUP_INSTRUCTIONS.md"

# Create monitoring configuration
cat > .do/monitoring.yaml << 'EOF'
# DigitalOcean monitoring alerts
alerts:
  - name: high_cpu
    type: CPU_UTILIZATION
    threshold: 80
    window: 5m
    
  - name: high_memory
    type: MEMORY_UTILIZATION
    threshold: 80
    window: 5m
    
  - name: high_response_time
    type: RESPONSE_TIME
    threshold: 2000  # 2 seconds
    window: 5m
    
  - name: error_rate
    type: ERROR_RATE
    threshold: 5  # 5%
    window: 5m

# Scaling rules
scaling:
  min_instances: 1
  max_instances: 5
  target_cpu_utilization: 70
  target_memory_utilization: 70
EOF

print_success "Monitoring configuration created"

# Final instructions
echo ""
echo -e "${GREEN}🎉 Setup Complete!${NC}"
echo ""
echo "📋 Next Steps:"
echo "1. Review and update environment variables in .do/.env"
echo "2. Run: ./deploy.sh to deploy to DigitalOcean"
echo "3. Read: .do/SETUP_INSTRUCTIONS.md for detailed setup"
echo ""
echo "💡 Estimated monthly cost: $35-67/month"
echo "🚀 Deployment time: 5-10 minutes"
echo "📧 Support: support@refundguard.com"
echo ""
echo -e "${BLUE}Your Refund Guard SaaS is ready for deployment!${NC}"