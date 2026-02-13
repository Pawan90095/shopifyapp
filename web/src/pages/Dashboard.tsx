import { Page, Layout, Card, Text, InlineStack, Box } from '@shopify/polaris';
import { useEffect, useState } from 'react';
import { StatCard } from './components/StatCard';
import { RecentRefunds } from './components/RecentRefunds';
import { FraudAlerts } from './components/FraudAlerts';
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

export function Dashboard() {
  const [stats, setStats] = useState<FraudStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await api.get('/api/fraud-detection/stats');
        setStats(data);
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const totalRefunds = stats?.totalRefunds || 0;
  const totalAmount = stats?.totalAmount || 0;
  const fraudCases = (stats?.highRiskCount || 0) + (stats?.mediumRiskCount || 0);
  const approvalRate =
    totalRefunds > 0
      ? Math.max(0, 100 - ((stats?.highRiskCount || 0) / totalRefunds) * 100)
      : 0;

  return (
    <Page title="Dashboard" fullWidth>
      <Layout>
        <Layout.Section>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <StatCard
              title="Total refunds"
              value={loading ? '...' : totalRefunds}
              trend={{ value: 0, isPositive: true }}
              color="success"
            />
            <StatCard
              title="Total refunded amount"
              value={loading ? '...' : `$${totalAmount.toFixed(2)}`}
              trend={{ value: 0, isPositive: true }}
              color="warning"
            />
            <StatCard
              title="Fraud cases"
              value={loading ? '...' : fraudCases}
              trend={{ value: 0, isPositive: false }}
              color="critical"
            />
            <StatCard
              title="Approval rate"
              value={loading ? '...' : `${approvalRate.toFixed(0)}%`}
              trend={{ value: 0, isPositive: true }}
              color="info"
            />
          </div>

          <Layout>
            <Layout.Section>
              <RecentRefunds />
            </Layout.Section>
            <Layout.Section>
              <FraudAlerts />
            </Layout.Section>
            <Layout.Section>
              <Card>
                <Text variant="headingMd" as="h2">
                  Overview
                </Text>
                <Box paddingBlockStart="200">
                  <InlineStack gap="400">
                    <Text variant="bodyMd" as="p">
                      High risk refunds: {stats?.highRiskCount || 0}
                    </Text>
                    <Text variant="bodyMd" as="p">
                      Avg fraud score: {(stats?.avgFraudScore || 0).toFixed(1)}
                    </Text>
                  </InlineStack>
                </Box>
              </Card>
            </Layout.Section>
          </Layout>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
