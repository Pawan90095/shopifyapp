import { Page, Card, Text, InlineStack, Button } from '@shopify/polaris';

export function TeamManagement() {
  return (
    <Page title="Team Management">
      <Card>
        <Text variant="headingMd" as="h2">Team Management</Text>
        <InlineStack gap="200" blockAlign="center">
          <Text variant="bodyMd" as="p">
            Team management features are coming soon!
          </Text>
          <Button variant="primary">
            Invite Team Member
          </Button>
        </InlineStack>
      </Card>
    </Page>
  );
}