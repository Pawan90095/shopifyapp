import { Card, Text, Badge, Button } from '@shopify/polaris';
import { useQuery } from 'react-query';
import { api } from '../../utils/api';
import { format } from 'date-fns';

export function RecentRefunds() {
  const { data: refunds, isLoading } = useQuery(
    'recent-refunds',
    () => api.get('/api/refunds?limit=5').then(res => res.data)
  );

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'low':
        return <Badge status="success">Low</Badge>;
      case 'medium':
        return <Badge status="warning">Medium</Badge>;
      case 'high':
        return <Badge status="critical">High</Badge>;
      default:
        return <Badge>Unknown</Badge>;
    }
  };

  if (isLoading) {
    return (
      <Card title="Recent Refunds">
        <Card.Section>
          <Text as="p">Loading recent refunds...</Text>
        </Card.Section>
      </Card>
    );
  }

  return (
    <Card title="Recent Refunds">
      <Card.Section>
        {refunds?.refunds?.map((refund: any) => (
          <div key={refund._id} style={{ 
            padding: '12px', 
            borderBottom: '1px solid #e1e3e5',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <Text variant="bodyMd" as="p" fontWeight="bold">{refund.customerName}</Text>
              <Text variant="bodySm" as="p" color="subdued">{refund.customerEmail}</Text>
              <Text variant="bodySm" as="p">${refund.refundAmount.toFixed(2)}</Text>
            </div>
            <div style={{ textAlign: 'right' }}>
              {getRiskBadge(refund.fraudRisk)}
              <Text variant="bodySm" as="p" color="subdued" style={{ marginTop: '4px' }}>
                {format(new Date(refund.processingTime.requestedAt), 'MMM dd, HH:mm')}
              </Text>
            </div>
          </div>
        ))}
      </Card.Section>
      <Card.Section>
        <Button fullWidth>View All Refunds</Button>
      </Card.Section>
    </Card>
  );
}