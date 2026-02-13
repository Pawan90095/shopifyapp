import { Page, Card, Text, InlineStack, Button } from '@shopify/polaris';

export function SubscriptionPlans() {
  return (
    <Page title="Subscription Plans">
      <Card>
        <Text variant="headingMd" as="h2">Subscription Plans</Text>
        <InlineStack gap="200" blockAlign="center">
          <Text variant="bodyMd" as="p">
            Subscription plans are coming soon!
          </Text>
          <Button variant="primary">
            View Plans
          </Button>
        </InlineStack>
      </Card>
    </Page>
  );
}