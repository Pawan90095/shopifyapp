import { Card, Text, Badge } from '@shopify/polaris';
import { useQuery } from 'react-query';
import { api } from '../../utils/api';

export function FraudAlerts() {
  const { data: alerts, isLoading } = useQuery(
    'fraud-alerts',
    () => api.get('/api/fraud-detection/high-risk?limit=3').then(res => res.data)
  );

  if (isLoading) {
    return (
      <Card title="Fraud Alerts">
        <Card.Section>
          <Text as="p">Loading fraud alerts...</Text>
        </Card.Section>
      </Card>
    );
  }

  return (
    <Card title="Fraud Alerts">
      <Card.Section>
        {alerts?.refunds?.map((alert: any) => (
          <div key={alert._id} style={{ 
            padding: '12px', 
            borderBottom: '1px solid #e1e3e5',
            backgroundColor: '#feeadd',
            borderRadius: '4px',
            marginBottom: '8px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text variant="bodyMd" as="p" fontWeight="bold">{alert.customerName}</Text>
                <Text variant="bodySm" as="p" color="subdued">{alert.customerEmail}</Text>
                <Text variant="bodySm" as="p">${alert.refundAmount.toFixed(2)}</Text>
              </div>
              <div style={{ textAlign: 'right' }}>
                <Badge status="critical">Score: {alert.fraudScore}</Badge>
                <Text variant="bodySm" as="p" color="subdued" style={{ marginTop: '4px' }}>
                  {alert.fraudFlags?.length} flags
                </Text>
              </div>
            </div>
          </div>
        ))}
      </Card.Section>
    </Card>
  );
}