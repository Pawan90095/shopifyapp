import { Page, Layout, Card, Text, Badge, Button, ButtonGroup } from '@shopify/polaris';
import { useQuery } from 'react-query';
import { LineChart, BarChart, PieChart } from './components/charts';
import { StatCard } from './components/StatCard';
import { RecentRefunds } from './components/RecentRefunds';
import { FraudAlerts } from './components/FraudAlerts';
import { api } from '../utils/api';

export function Dashboard() {
  const { data: analytics, isLoading: analyticsLoading } = useQuery(
    'analytics',
    () => api.get('/api/analytics/dashboard').then(res => res.data)
  );

  const { data: fraudStats, isLoading: fraudLoading } = useQuery(
    'fraud-stats',
    () => api.get('/api/fraud-detection/stats').then(res => res.data)
  );

  if (analyticsLoading || fraudLoading) {
    return (
      <Page title="Dashboard" fullWidth>
        <div style={{ padding: '20px' }}>
          <Text as="p">Loading dashboard data...</Text>
        </div>
      </Page>
    );
  }

  const stats = analytics?.overall || {};
  const fraudData = fraudStats || {};

  return (
    <Page title="Dashboard" fullWidth>
      <Layout>
        <Layout.Section>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '24px' }}>
            <StatCard
              title="Total Refunds"
              value={stats.totalRefunds || 0}
              trend={{ value: 12, isPositive: false }}
              color="critical"
            />
            <StatCard
              title="Total Amount"
              value={`$${(stats.totalAmount || 0).toLocaleString()}`}
              trend={{ value: 8, isPositive: false }}
              color="warning"
            />
            <StatCard
              title="Approved Rate"
              value={`${(((stats.approvedRefunds || 0) / (stats.totalRefunds || 1)) * 100).toFixed(1)}%`}
              trend={{ value: 5, isPositive: true }}
              color="success"
            />
            <StatCard
              title="Avg Processing Time"
              value={`${Math.round((stats.avgProcessingTime || 0) / (1000 * 60 * 60))}h`}
              trend={{ value: 15, isPositive: true }}
              color="highlight"
            />
          </div>
        </Layout.Section>

        <Layout.Section>
          <Layout>
            <Layout.Section oneThird>
              <FraudAlerts />
            </Layout.Section>
            <Layout.Section twoThirds>
              <RecentRefunds />
            </Layout.Section>
          </Layout>
        </Layout.Section>

        <Layout.Section>
          <Layout>
            <Layout.Section oneHalf>
              <Card title="Refund Trends">
                <Card.Section>
                  <LineChart data={analytics?.trends || []} />
                </Card.Section>
              </Card>
            </Layout.Section>
            <Layout.Section oneHalf>
              <Card title="Fraud Risk Distribution">
                <Card.Section>
                  <PieChart data={analytics?.fraud || []} />
                </Card.Section>
              </Card>
            </Layout.Section>
          </Layout>
        </Layout.Section>

        <Layout.Section>
          <Card title="Top Refund Reasons">
            <Card.Section>
              <BarChart data={analytics?.refundReasons || []} />
            </Card.Section>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}