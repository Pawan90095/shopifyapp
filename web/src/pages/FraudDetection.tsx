import { Page, Card, Text, Badge, InlineStack, Select, Box } from '@shopify/polaris';
import { useEffect, useState } from 'react';
import { api } from '../utils/api';

type FraudStats = {
  totalRefunds: number;
  totalAmount: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  avgFraudScore: number;
  maxFraudScore: number;
};

type HighRiskResponse = {
  refunds: any[];
  totalPages: number;
  currentPage: number;
  total: number;
};

const timeRangeOptions = [
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 90 days', value: '90d' },
  { label: 'Last year', value: '1y' },
];

export function FraudDetection() {
  const [stats, setStats] = useState<FraudStats | null>(null);
  const [highRisk, setHighRisk] = useState<HighRiskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [statsResult, highRiskResult] = await Promise.all([
          api.get(`/api/fraud-detection/stats?timeRange=${timeRange}`),
          api.get('/api/fraud-detection/high-risk'),
        ]);

        setStats(statsResult);
        setHighRisk(highRiskResult);
      } catch {
        setStats(null);
        setHighRisk(null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [timeRange]);

  return (
    <Page title="Fraud detection">
      <Card>
        <InlineStack align="space-between" blockAlign="center">
          <Text variant="headingMd" as="h2">
            Fraud overview
          </Text>
          <Select
            label="Time range"
            labelHidden
            options={timeRangeOptions}
            value={timeRange}
            onChange={setTimeRange}
          />
        </InlineStack>
        <Box paddingBlockStart="200">
          <InlineStack gap="400">
            <InlineStack gap="200" blockAlign="center">
              <Text variant="bodyMd" as="p">
                High risk:
              </Text>
              <Badge tone="critical">
                {(stats?.highRiskCount ?? 0).toString()}
              </Badge>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              <Text variant="bodyMd" as="p">
                Medium risk:
              </Text>
              <Badge tone="warning">
                {(stats?.mediumRiskCount ?? 0).toString()}
              </Badge>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              <Text variant="bodyMd" as="p">
                Low risk:
              </Text>
              <Badge tone="success">
                {(stats?.lowRiskCount ?? 0).toString()}
              </Badge>
            </InlineStack>
          </InlineStack>
          <Box paddingBlockStart="200">
            <Text variant="bodyMd" as="p">
              Average fraud score: {(stats?.avgFraudScore || 0).toFixed(1)} · Max:{' '}
              {(stats?.maxFraudScore || 0).toFixed(0)}
            </Text>
          </Box>
        </Box>
      </Card>

      <Box paddingBlockStart="400">
        <Card>
          <Text variant="headingMd" as="h2">
            High-risk refunds
          </Text>
          <Box paddingBlockStart="200">
            {!highRisk || highRisk.refunds.length === 0 ? (
              <Text variant="bodyMd" as="p">
                No high-risk refunds found.
              </Text>
            ) : (
              highRisk.refunds.map((refund) => (
                <Box key={refund._id} padding="300">
                  <InlineStack align="space-between" blockAlign="center">
                    <Box>
                      <Text variant="headingSm" as="h3">
                        Order #{refund.shopifyOrderId}
                      </Text>
                      <Text variant="bodySm" as="p">
                        {refund.customerEmail} · {refund.refundAmount} {refund.currency}
                      </Text>
                    </Box>
                    <InlineStack gap="200" blockAlign="center">
                      <Badge tone="critical">
                        {`Fraud ${refund.fraudRisk} (${(refund.fraudScore || 0).toString()})`}
                      </Badge>
                      <Badge>{refund.refundStatus || 'pending'}</Badge>
                    </InlineStack>
                  </InlineStack>
                </Box>
              ))
            )}
          </Box>
        </Card>
      </Box>
    </Page>
  );
}
