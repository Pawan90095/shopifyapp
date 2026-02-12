import { List, Text } from '@shopify/polaris';

interface FraudFlagsListProps {
  patterns: Array<{
    _id: {
      flag: string;
      risk: string;
    };
    count: number;
    avgFraudScore: number;
    totalAmount: number;
  }>;
}

export function FraudFlagsList({ patterns }: FraudFlagsListProps) {
  const flagDescriptions: Record<string, string> = {
    'multiple_refunds_same_day': 'Customer requested multiple refunds in one day',
    'high_value_refund': 'Refund amount is unusually high',
    'new_customer': 'Customer made their first order recently',
    'suspicious_email': 'Email address appears suspicious',
    'rapid_refund_request': 'Refund requested very quickly after order',
    'unusual_refund_pattern': 'Refund pattern is unusual for this store',
    'chargeback_history': 'Customer has history of chargebacks'
  };

  return (
    <List>
      {patterns?.map((pattern, index) => (
        <List.Item key={index}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
            <div>
              <Text variant="bodyMd" as="p" fontWeight="bold">
                {pattern._id.flag.replace(/_/g, ' ').toUpperCase()}
              </Text>
              <Text variant="bodySm" as="p" color="subdued">
                {flagDescriptions[pattern._id.flag] || 'Unknown pattern'}
              </Text>
            </div>
            <div style={{ textAlign: 'right' }}>
              <Text variant="bodyMd" as="p" fontWeight="bold">
                {pattern.count} cases
              </Text>
              <Text variant="bodySm" as="p" color="subdued">
                Avg score: {pattern.avgFraudScore.toFixed(1)}
              </Text>
            </div>
          </div>
        </List.Item>
      ))}
    </List>
  );
}