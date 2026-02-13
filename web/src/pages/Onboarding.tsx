import { Page, Card, Text, InlineStack, Button } from '@shopify/polaris';

export function Onboarding() {
  return (
    <Page title="Welcome to Refund Guard">
      <Card>
        <Text variant="headingMd" as="h2">Getting Started</Text>
        <InlineStack gap="200" blockAlign="center">
          <Text variant="bodyMd" as="p">
            Welcome to Refund Guard! Let's get you set up.
          </Text>
          <Button variant="primary">
            Start Setup
          </Button>
        </InlineStack>
      </Card>
    </Page>
  );
}