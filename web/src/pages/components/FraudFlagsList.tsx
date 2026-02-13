import { Card, Text } from '@shopify/polaris';

export function FraudFlagsList() {
  return (
    <Card>
      <Text variant="headingMd" as="h2">Fraud Flags</Text>
      <Text variant="bodyMd" as="p">No fraud flags to display</Text>
    </Card>
  );
}