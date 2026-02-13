import { Card, Text, Badge } from '@shopify/polaris';

export function FraudAlerts() {
  return (
    <Card>
      <Text variant="headingMd" as="h2">Fraud Alerts</Text>
      <Text variant="bodyMd" as="p">No fraud alerts at this time</Text>
    </Card>
  );
}