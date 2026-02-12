#!/bin/bash

# 🚀 Refund Guard SaaS - DigitalOcean Deployment Script
# This script deploys your SaaS to DigitalOcean App Platform in 5 minutes!

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to print colored output
print_header() {
    echo -e "${CYAN}╔══════════════════════════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC}                          ${GREEN}🚀 Refund Guard SaaS - DigitalOcean Deployment${NC}                            ${CYAN}║${NC}"
    echo -e "${CYAN}╚══════════════════════════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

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

print_step() {
    echo -e "${PURPLE}[STEP]${NC} $1"
}

# Welcome message
print_header

print_status "Starting deployment of Refund Guard SaaS to DigitalOcean..."
echo ""

# Check prerequisites
print_step "Checking prerequisites..."

# Check if Git is available
if ! command -v git &> /dev/null; then
    print_error "Git is not installed. Please install Git first."
    exit 1
fi

# Check if Git repository exists
if [ ! -d ".git" ]; then
    print_status "Initializing Git repository..."
    git init
    git add .
    git commit -m "Initial commit for DigitalOcean deployment"
    print_success "Git repository initialized"
fi

# Check if GitHub remote exists
if ! git remote get-url origin &> /dev/null; then
    print_warning "No GitHub remote found. You'll need to push to GitHub first."
    echo ""
    echo "📋 Quick GitHub Setup:"
    echo "1. Create a new repository at: https://github.com/new"
    echo "2. Copy the repository URL"
    echo "3. Run: git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git"
    echo "4. Run: git push -u origin main"
    echo ""
    read -p "Press Enter after pushing to GitHub..."
fi

# Get GitHub repository URL
GITHUB_REPO=$(git remote get-url origin | sed 's/\.git$//' | sed 's/https:\/\/github.com\///')
print_success "GitHub repository found: $GITHUB_REPO"

# Check if doctl is installed
if ! command -v doctl &> /dev/null; then
    print_status "Installing DigitalOcean CLI (doctl)..."
    
    # Detect OS and install doctl
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        LATEST_VERSION=$(curl -s https://api.github.com/repos/digitalocean/doctl/releases/latest | grep 'tag_name' | cut -d'"' -f4 | sed 's/v//')
        curl -sL "https://github.com/digitalocean/doctl/releases/download/v${LATEST_VERSION}/doctl-${LATEST_VERSION}-linux-amd64.tar.gz" | tar -xzv
        sudo mv doctl /usr/local/bin
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if command -v brew &> /dev/null; then
            brew install doctl
        else
            print_error "Homebrew not found. Please install doctl manually: https://docs.digitalocean.com/reference/doctl/how-to/install/"
            exit 1
        fi
    else
        print_error "Unsupported operating system. Please install doctl manually."
        exit 1
    fi
    
    print_success "DigitalOcean CLI installed successfully"
fi

# Check if doctl is authenticated
print_step "Checking DigitalOcean authentication..."
if ! doctl account get &> /dev/null; then
    print_error "DigitalOcean CLI not authenticated. Please run: doctl auth init"
    echo ""
    echo "🔑 To get your API token:"
    echo "1. Go to: https://cloud.digitalocean.com/account/api/tokens"
    echo "2. Click 'Generate New Token'"
    echo "3. Copy the token"
    echo "4. Run: doctl auth init"
    echo "5. Paste your token when prompted"
    echo ""
    read -p "Press Enter after authenticating..."
fi

print_success "DigitalOcean authentication verified"

# Update app.yaml with GitHub repo
print_step "Configuring DigitalOcean app..."
if [ -f ".do/app.yaml" ]; then
    sed -i.bak "s|YOUR_GITHUB_USERNAME/YOUR_REPO|$GITHUB_REPO|g" .do/app.yaml
    print_success "App configuration updated"
else
    print_error "DigitalOcean app configuration not found. Please ensure .do/app.yaml exists."
    exit 1
fi

# Create environment variables file
print_step "Creating environment variables template..."
cat > .env.deployment << 'EOF'
# DigitalOcean App Platform Environment Variables
# Copy these to your DigitalOcean App Platform settings

# Application
NODE_ENV=production
PORT=3000
HOST=https://your-app-name.ondigitalocean.app
FRONTEND_URL=https://your-app-name.ondigitalocean.app

# Security - CHANGE THESE!
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-here-CHANGE-THIS
BCRYPT_ROUNDS=12
SESSION_SECRET=your-session-secret-here-CHANGE-THIS

# Database (will be provided by DigitalOcean)
MONGODB_URI=${db.DATABASE_URL}
REDIS_URL=${redis.REDIS_URL}

# Shopify - Get from https://partners.shopify.com
SHOPIFY_API_KEY=your_shopify_api_key_here
SHOPIFY_API_SECRET=your_shopify_api_secret_here
SHOPIFY_SCOPES=read_orders,write_orders,read_customers,write_customers,read_products,write_products

# Stripe - Get from https://stripe.com
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key_here
STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key_here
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

print_success "Environment variables template created at .env.deployment"

# Create deployment instructions
cat > DEPLOYMENT_STEPS.md << 'EOF'
# 🚀 Deployment Steps

## 1. Get Required API Keys

### Shopify API Keys
- Go to: https://partners.shopify.com
- Create new app
- Copy API Key and API Secret

### Stripe API Keys
- Go to: https://stripe.com
- Get your secret key and webhook secret

## 2. Create DigitalOcean App
```bash
# Deploy to DigitalOcean
doctl apps create --spec .do/app.yaml

# Get your app URL
APP_URL=$(doctl apps list | grep refund-guard-saas | awk '{print $2}')
echo "Your app will be available at: https://$APP_URL.ondigitalocean.app"
```

## 3. Set Environment Variables
1. Go to DigitalOcean App Platform dashboard
2. Find your newly created app
3. Go to Settings > Environment Variables
4. Add all variables from .env.deployment
5. Update with your actual API keys

## 4. Configure Custom Domain (Optional)
1. In DigitalOcean dashboard, go to your app
2. Click on "Settings" tab
3. Scroll to "Domains" section
4. Add your custom domain
5. Update DNS records to point to DigitalOcean

## 5. Set up Webhooks
- Stripe webhook: `https://your-app.ondigitalocean.app/api/webhooks/stripe`
- Shopify webhook: `https://your-app.ondigitalocean.app/api/webhooks/shopify`

## 6. Submit to Shopify App Store
1. Go to: https://partners.shopify.com
2. Create new app listing
3. Use your deployed app URL
4. Submit for review

## 🎉 You're live!
Start marketing and getting customers!
EOF

print_success "Deployment steps created at DEPLOYMENT_STEPS.md"

# Ask user for confirmation
echo ""
print_warning "Before proceeding, make sure you have:"
echo "✅ DigitalOcean account with payment method"
echo "✅ GitHub repository with your code"
echo "✅ Shopify Partner account (for API keys)"
echo "✅ Stripe account (for billing)"
echo ""
read -p "Are you ready to deploy? (y/N): " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    print_step "Creating DigitalOcean app..."
    
    # Create the app
    if doctl apps create --spec .do/app.yaml; then
        print_success "🎉 App created successfully!"
        echo ""
        print_status "Your Refund Guard SaaS is being deployed to DigitalOcean!"
        print_status "This will take 5-10 minutes..."
        echo ""
        print_warning "Next steps:"
        echo "1. Set up environment variables in DigitalOcean dashboard"
        echo "2. Get your API keys from Shopify and Stripe"
        echo "3. Configure your custom domain (optional)"
        echo "4. Submit to Shopify App Store"
        echo ""
        print_success "🚀 Deployment initiated! Check your DigitalOcean dashboard for progress."
        
        # Show app URL
        APP_ID=$(doctl apps list | grep refund-guard-saas | awk '{print $1}')
        if [ -n "$APP_ID" ]; then
            echo ""
            print_status "App ID: $APP_ID"
            print_status "Check deployment status at: https://cloud.digitalocean.com/apps/$APP_ID"
        fi
        
    else
        print_error "❌ App creation failed. Please check the error above."
        print_status "Common issues:"
        echo "• Make sure you're authenticated with doctl"
        echo "• Check if GitHub repository is public or you have access"
        echo "• Verify your DigitalOcean account has payment method"
        echo ""
        print_status "Run 'doctl auth init' to authenticate again"
        exit 1
    fi
else
    print_status "Deployment cancelled. You can deploy later by running:"
    echo "doctl apps create --spec .do/app.yaml"
    echo ""
    print_status "Or use the deployment steps in DEPLOYMENT_STEPS.md"
fi

# Final message
echo ""
echo -e "${GREEN}🎉 Setup Complete!${NC}"
echo ""
echo "📋 Files created:"
echo "• .do/app.yaml - DigitalOcean app configuration"
echo "• .env.deployment - Environment variables template"
echo "• DEPLOYMENT_STEPS.md - Detailed deployment guide"
echo ""
echo "💡 Estimated monthly cost: $35-67/month"
echo "🚀 Your SaaS is ready for deployment!"
echo "📧 Support: support@refundguard.com"
echo ""
echo -e "${BLUE}Happy deploying! 🚀${NC}"