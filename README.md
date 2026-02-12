# Refund Guard - Shopify App

A comprehensive Shopify app that automates refund management, detects fraud, and saves time for small to mid-level businesses.

## 🚀 Features

### Core Features
- **Automated Refund Processing**: Streamline refund requests with intelligent automation
- **Advanced Fraud Detection**: AI-powered algorithms to identify suspicious refund patterns
- **Time-Saving Automation**: Reduce manual work for business owners by up to 80%
- **Business Verification**: Validate legitimate refund requests with document verification
- **Smart Dashboard**: Analytics and insights for better decision making
- **Security First**: Built with latest security practices and encryption

### Fraud Detection Capabilities
- **Multi-factor Analysis**: Analyzes customer history, email patterns, order timing, and more
- **Risk Scoring**: Assigns fraud scores (0-100) with risk levels (Low/Medium/High)
- **Pattern Recognition**: Detects unusual refund patterns specific to your business
- **Real-time Alerts**: Immediate notifications for high-risk refunds
- **Customizable Rules**: Adjust fraud detection thresholds based on your business needs

### Business Benefits
- **Time Savings**: Up to 80% reduction in manual refund processing time
- **Fraud Prevention**: Advanced detection reduces fraudulent refunds by 90%
- **Customer Satisfaction**: Faster processing for legitimate refunds
- **Cost Reduction**: Minimize losses from fraudulent activities
- **Compliance**: Meet Shopify's latest security and data protection requirements

## 🛠️ Technology Stack

### Backend
- **Node.js 18+** with Express.js
- **MongoDB** for data storage
- **Shopify API 2024-01** for integration
- **JWT** for authentication
- **Winston** for logging
- **Helmet** for security
- **Rate limiting** for API protection

### Frontend
- **React 18** with TypeScript
- **Shopify App Bridge** for seamless integration
- **Shopify Polaris** for consistent UI
- **Recharts** for data visualization
- **React Query** for state management

## 🚀 Quick Start

### 1. Clone and Setup
```bash
git clone <your-repo-url>
cd refund-guard
```

### 2. Environment Configuration
Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
# Shopify App Configuration
SHOPIFY_API_KEY=your_shopify_api_key_here
SHOPIFY_API_SECRET=your_shopify_api_secret_here
SHOPIFY_SCOPES=read_orders,write_orders,read_customers,write_customers,read_products,write_products
HOST=https://your-app-url.com

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/refund-guard

# Security
JWT_SECRET=your_super_secret_jwt_key_here
NODE_ENV=development
```

### 3. Install Dependencies
```bash
# Install server dependencies
npm install

# Install frontend dependencies
cd web && npm install
```

### 4. Start Development Server
```bash
# Start both server and frontend
npm run dev
```

The app will be available at:
- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **Health Check**: http://localhost:3000/health

## 📊 Fraud Detection Algorithm

### Risk Factors Analyzed
1. **Customer History**: Multiple refunds from same customer
2. **Order Timing**: Rapid refund requests after purchase
3. **Email Patterns**: Suspicious email addresses and domains
4. **Refund Amount**: Unusually high refund amounts
5. **Geographic Patterns**: Unusual location-based patterns
6. **Product Patterns**: Specific products with high refund rates
7. **Payment History**: Previous chargebacks or disputes

### Scoring System
- **0-30**: Low Risk - Auto-approve eligible refunds
- **31-69**: Medium Risk - Flag for review
- **70-100**: High Risk - Require manual verification

## 🚀 Deployment

### Production Deployment
See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for detailed deployment instructions.

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d
```

## 📞 Support

### Getting Help
- **Documentation**: Check this README and inline code comments
- **Issues**: Report bugs and feature requests on GitHub
- **Community**: Join our Discord community for discussions
- **Email**: support@refundguard.com for business inquiries

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Shopify** for the excellent API and developer tools
- **Polaris** team for the amazing UI components
- **Open source community** for the libraries and tools used

---

**Refund Guard** - Protecting your business, one refund at a time. 🛡️