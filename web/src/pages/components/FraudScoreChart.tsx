import { Card, Text, ProgressBar } from '@shopify/polaris';

export function FraudScoreChart() {
  return (
    <Card>
      <Text variant="headingMd" as="h2">Fraud Score Distribution</Text>
      <Text variant="bodyMd" as="p">Low Risk: 0%</Text>
      <ProgressBar progress={0} size="small" />
      <Text variant="bodyMd" as="p">Medium Risk: 0%</Text>
      <ProgressBar progress={0} size="small" />
      <Text variant="bodyMd" as="p">High Risk: 0%</Text>
      <ProgressBar progress={0} size="small" />
    </Card>
  );
}