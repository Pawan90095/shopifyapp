// Mock data service for testing without MongoDB
const mockRefunds = [
  {
    _id: '1',
    shopifyOrderId: 'order_123',
    shopifyRefundId: 'refund_456',
    shopDomain: 'test-store.myshopify.com',
    customerId: 'customer_789',
    customerEmail: 'john.doe@example.com',
    customerName: 'John Doe',
    refundAmount: 99.99,
    currency: 'USD',
    refundReason: 'Product not as described',
    refundStatus: 'pending',
    fraudScore: 25,
    fraudRisk: 'low',
    fraudFlags: [],
    orderDetails: {
      orderDate: '2024-02-01T10:00:00Z',
      totalAmount: 99.99,
      items: [
        {
          productId: 'prod_123',
          variantId: 'var_456',
          title: 'Test Product',
          quantity: 1,
          price: 99.99
        }
      ]
    },
    processingTime: {
      requestedAt: '2024-02-11T10:00:00Z',
      approvedAt: null,
      processedAt: null,
      completedAt: null
    },
    autoProcessed: false,
    processedBy: 'system'
  },
  {
    _id: '2',
    shopifyOrderId: 'order_124',
    shopDomain: 'test-store.myshopify.com',
    customerId: 'customer_790',
    customerEmail: 'jane.smith@gmail.com',
    customerName: 'Jane Smith',
    refundAmount: 149.99,
    currency: 'USD',
    refundReason: 'Defective product',
    refundStatus: 'approved',
    fraudScore: 15,
    fraudRisk: 'low',
    fraudFlags: [],
    orderDetails: {
      orderDate: '2024-02-02T14:30:00Z',
      totalAmount: 149.99,
      items: [
        {
          productId: 'prod_124',
          variantId: 'var_457',
          title: 'Premium Product',
          quantity: 1,
          price: 149.99
        }
      ]
    },
    processingTime: {
      requestedAt: '2024-02-11T11:30:00Z',
      approvedAt: '2024-02-11T12:00:00Z',
      processedAt: null,
      completedAt: null
    },
    autoProcessed: true,
    processedBy: 'system'
  },
  {
    _id: '3',
    shopifyOrderId: 'order_125',
    shopDomain: 'test-store.myshopify.com',
    customerId: 'customer_791',
    customerEmail: 'tempuser@tempmail.com',
    customerName: 'Suspicious User',
    refundAmount: 299.99,
    currency: 'USD',
    refundReason: 'Changed my mind',
    refundStatus: 'pending',
    fraudScore: 85,
    fraudRisk: 'high',
    fraudFlags: ['suspicious_email', 'high_value_refund', 'new_customer'],
    orderDetails: {
      orderDate: '2024-02-10T09:15:00Z',
      totalAmount: 299.99,
      items: [
        {
          productId: 'prod_125',
          variantId: 'var_458',
          title: 'Expensive Product',
          quantity: 1,
          price: 299.99
        }
      ]
    },
    processingTime: {
      requestedAt: '2024-02-11T13:45:00Z',
      approvedAt: null,
      processedAt: null,
      completedAt: null
    },
    autoProcessed: false,
    processedBy: 'system'
  }
];

const mockFraudStats = {
  totalRefunds: 3,
  totalAmount: 549.97,
  highRiskCount: 1,
  mediumRiskCount: 0,
  lowRiskCount: 2,
  avgFraudScore: 41.7,
  maxFraudScore: 85
};

const mockAnalytics = {
  overall: {
    totalRefunds: 3,
    totalAmount: 549.97,
    avgRefundAmount: 183.32,
    approvedRefunds: 1,
    rejectedRefunds: 0,
    pendingRefunds: 2
  },
  fraud: [
    { _id: 'low', count: 2, totalAmount: 249.98 },
    { _id: 'high', count: 1, totalAmount: 299.99 }
  ],
  trends: [
    { date: '2024-02-09', refunds: 0, amount: 0 },
    { date: '2024-02-10', refunds: 1, amount: 299.99 },
    { date: '2024-02-11', refunds: 2, amount: 249.98 }
  ],
  refundReasons: [
    { _id: 'Product not as described', count: 1, totalAmount: 99.99 },
    { _id: 'Defective product', count: 1, totalAmount: 149.99 },
    { _id: 'Changed my mind', count: 1, totalAmount: 299.99 }
  ]
};

// Mock service functions
const MockDataService = {
  getRefunds: async (filters = {}) => {
    // Simulate database delay
    await new Promise(resolve => setTimeout(resolve, 500));
    return {
      refunds: mockRefunds,
      totalPages: 1,
      currentPage: 1,
      total: mockRefunds.length
    };
  },

  getRefundById: async (id) => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return mockRefunds.find(refund => refund._id === id) || null;
  },

  createRefund: async (refundData) => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const newRefund = {
      _id: Date.now().toString(),
      ...refundData,
      fraudScore: Math.floor(Math.random() * 100),
      fraudRisk: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low',
      fraudFlags: [],
      processingTime: {
        requestedAt: new Date().toISOString(),
        approvedAt: null,
        processedAt: null,
        completedAt: null
      }
    };
    mockRefunds.push(newRefund);
    return newRefund;
  },

  updateRefundStatus: async (id, status, notes) => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const refund = mockRefunds.find(r => r._id === id);
    if (refund) {
      refund.refundStatus = status;
      if (notes) refund.notes = notes;
      if (status === 'approved') {
        refund.processingTime.approvedAt = new Date().toISOString();
      } else if (status === 'completed') {
        refund.processingTime.completedAt = new Date().toISOString();
      }
    }
    return refund;
  },

  getFraudStats: async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockFraudStats;
  },

  getHighRiskRefunds: async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      refunds: mockRefunds.filter(r => r.fraudRisk === 'high'),
      totalPages: 1,
      currentPage: 1,
      total: mockRefunds.filter(r => r.fraudRisk === 'high').length
    };
  },

  getAnalytics: async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return mockAnalytics;
  }
};

module.exports = MockDataService;