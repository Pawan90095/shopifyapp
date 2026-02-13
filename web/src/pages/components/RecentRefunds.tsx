import { Card, Text, Badge } from '@shopify/polaris';

export function RecentRefunds() {
  return (
    <Card>
      <Text variant="headingMd" as="h2">Recent Refunds</Text>
      <Text variant="bodyMd" as="p">No recent refunds to display</Text>
    </Card>
  );
}