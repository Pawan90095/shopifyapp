import { Page, Layout, Card, Text, Badge, Button, ButtonGroup } from '@shopify/polaris';
import { useQuery } from 'react-query';
import { api } from '../utils/api';
import { FraudScoreChart } from './components/FraudScoreChart';
import { FraudFlagsList } from './components/FraudFlagsList';

export function FraudDetection() {
  const { data: fraudStats, isLoading: statsLoading } = useQuery(
    'fraud-stats',
    () => api.get('/api/fraud-detection/stats').then(res => res.data)
  );

  const { data: highRiskRefunds, isLoading: highRiskLoading } = useQuery(
    'high-risk-refunds',
    () => api.get('/api/fraud-detection/high-risk').then(res => res.data)
  );

  const { data: fraudPatterns, isLoading: patternsLoading } = useQuery(
    'fraud-patterns',
    () => api.get('/api/fraud-detection/patterns').then(res => res.data)
  );

  if (statsLoading || highRiskLoading || patternsLoading) {
    return (
      <Page title="Fraud Detection" fullWidth>
        <div style={{ padding: '20px' }}>
          <Text as="p">Loading fraud detection data...</Text>
        </div>
      </Page>
    );
  }

  return (
    <Page title="Fraud Detection" fullWidth>
      <Layout>
        <Layout.Section>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '24px' }}>
            <Card title="Fraud Detection Stats">
              <Card.Section>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Text variant="bodyMd" as="span">Total Refunds Analyzed</Text>
                  <Text variant="bodyMd" as="span" fontWeight="bold">{fraudStats?.totalRefunds || 0}</Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Text variant="bodyMd" as="span">High Risk Refunds</Text>
                  <Badge status="critical">{fraudStats?.highRiskCount || 0}</Badge>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Text variant="bodyMd" as="span">Medium Risk Refunds</Text>
                  <Badge status="warning">{fraudStats?.mediumRiskCount || 0}</Badge>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text variant="bodyMd" as="span">Average Fraud Score</Text>
                  <Text variant="bodyMd" as="span" fontWeight="bold">{fraudStats?.avgFraudScore?.toFixed(1) || 0}</Text>
                </div>
              </Card.Section>
            </Card>

            <Card title="Risk Distribution">
              <Card.Section>
                <FraudScoreChart data={fraudStats} />
              </Card.Section>
            </Card>
          </div>
        </Layout.Section>

        <Layout.Section>
          <Layout>
            <Layout.Section oneHalf>
              <Card title="High Risk Refunds">
                <Card.Section>
                  {highRiskRefunds?.refunds?.map((refund: any) => (
                    <div key={refund._id} style={{ padding: '12px', borderBottom: '1px solid #e1e3e5' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <Text variant="bodyMd" as="p" fontWeight="bold">{refund.customerName}</Text>
                          <Text variant="bodySm" as="p" color="subdued">{refund.customerEmail}</Text>
                          <Text variant="bodySm" as="p">${refund.refundAmount.toFixed(2)}</Text>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <Badge status="critical">Score: {refund.fraudScore}</Badge>
                          <Text variant="bodySm" as="p" color="subdued">
                            {new Date(refund.processingTime.requestedAt).toLocaleDateString()}
                          </Text>
                        </div>
                      </div>
                    </div>
                  ))}
                </Card.Section>
              </Card>
            </Layout.Section>

            <Layout.Section oneHalf>
              <Card title="Fraud Pattern Analysis">
                <Card.Section>
                  <FraudFlagsList patterns={fraudPatterns} />
                </Card.Section>
              </Card>
            </Layout.Section>
          </Layout>
        </Layout.Section>

        <Layout.Section>
          <Card title="Fraud Detection Settings">
            <Card.Section>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                <div>
                  <Text variant="headingSm" as="h3">Auto-Approval Threshold</Text>
                  <Text variant="bodyMd" as="p" color="subdued">
                    Refunds with fraud score below this threshold will be auto-approved
                  </Text>
                  <TextField
                    label="Score (0-100)"
                    type="number"
                    min={0}
                    max={100}
                    value="30"
                    onChange={() => {}}
                  />
                </div>
                <div>
                  <Text variant="headingSm" as="h3">Manual Review Threshold</Text>
                  <Text variant="bodyMd" as="p" color="subdued">
                    Refunds with fraud score above this threshold require manual review
                  </Text>
                  <TextField
                    label="Score (0-100)"
                    type="number"
                    min={0}
                    max={100}
                    value="70"
                    onChange={() => {}}
                  />
                </div>
              </div>
            </Card.Section>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}