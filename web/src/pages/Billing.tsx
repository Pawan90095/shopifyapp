import React, { useState, useEffect } from 'react';
import { Page, Layout, Card, Text, Button, Badge, Banner, ProgressBar, Stack } from '@shopify/polaris';
import { useQuery } from 'react-query';
import { api } from '../../utils/api';

export function Billing() {
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const { data: subscription, isLoading: subscriptionLoading } = useQuery(
    'subscription',
    () => api.get('/api/subscriptions/current').then(res => res.data)
  );

  const { data: plans, isLoading: plansLoading } = useQuery(
    'plans',
    () => api.get('/api/subscriptions/plans').then(res => res.data)
  );

  if (subscriptionLoading || plansLoading) {
    return (
      <Page title="Billing & Subscription">
        <div style={{ padding: '20px' }}>
          <Text as="p">Loading billing information...</Text>
        </div>
      </Page>
    );
  }

  const currentPlan = subscription?.plan;
  const currentSubscription = subscription?.subscription;
  const usage = subscription?.usage;
  const limits = subscription?.limits;

  const handleSubscribe = async (plan: string, cycle: 'monthly' | 'yearly') => {
    try {
      await api.post('/api/subscriptions/subscribe', {
        plan,
        billingCycle: cycle
      });
      // Refresh subscription data
      window.location.reload();
    } catch (error) {
      console.error('Subscription error:', error);
    }
  };

  const handleCancel = async () => {
    try {
      await api.post('/api/subscriptions/cancel');
      // Refresh subscription data
      window.location.reload();
    } catch (error) {
      console.error('Cancellation error:', error);
    }
  };

  const handleReactivate = async () => {
    try {
      await api.post('/api/subscriptions/reactivate');
      // Refresh subscription data
      window.location.reload();
    } catch (error) {
      console.error('Reactivation error:', error);
    }
  };

  const getUsagePercentage = (used: number, limit: number) => {
    return Math.min((used / limit) * 100, 100);
  };

  return (
    <Page title="Billing & Subscription">
      <Layout>
        <Layout.Section>
          <Card title="Current Subscription">
            <Card.Section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <Text variant="headingMd" as="h3">{currentPlan?.displayName} Plan</Text>
                  <Text variant="bodySm" as="p" color="subdued">
                    {subscription?.isTrialActive ? (
                      <>Trial ends in {subscription?.trialDaysRemaining} days</>
                    ) : (
                      <>Next billing: {new Date(currentSubscription?.nextBillingDate).toLocaleDateString()}</>
                    )}
                  </Text>
                </div>
                <Badge status={currentSubscription?.status === 'active' ? 'success' : 'warning'}>
                  {currentSubscription?.status}
                </Badge>
              </div>

              {currentSubscription?.cancelAtPeriodEnd && (
                <Banner status="warning">
                  Your subscription will be cancelled at the end of the current billing period.
                </Banner>
              )}

              <Stack vertical spacing="tight">
                <div>
                  <Text variant="bodySm" as="span" color="subdued">Refunds Processed</Text>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <Text variant="bodyMd" as="span" fontWeight="bold">{usage?.refundsProcessed || 0} / {limits?.maxRefundsPerMonth}</Text>
                    <Text variant="bodySm" as="span" color="subdued">{getUsagePercentage(usage?.refundsProcessed || 0, limits?.maxRefundsPerMonth || 1).toFixed(0)}%</Text>
                  </div>
                  <ProgressBar progress={getUsagePercentage(usage?.refundsProcessed || 0, limits?.maxRefundsPerMonth || 1)} size="small" />
                </div>

                <div>
                  <Text variant="bodySm" as="span" color="subdued">Fraud Checks</Text>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <Text variant="bodyMd" as="span" fontWeight="bold">{usage?.fraudChecksPerformed || 0} / {limits?.maxFraudChecksPerMonth}</Text>
                    <Text variant="bodySm" as="span" color="subdued">{getUsagePercentage(usage?.fraudChecksPerformed || 0, limits?.maxFraudChecksPerMonth || 1).toFixed(0)}%</Text>
                  </div>
                  <ProgressBar progress={getUsagePercentage(usage?.fraudChecksPerformed || 0, limits?.maxFraudChecksPerMonth || 1)} size="small" />
                </div>
              </Stack>
            </Card.Section>

            <Card.Section>
              <div style={{ display: 'flex', gap: '8px' }}>
                {currentSubscription?.status === 'active' && !currentSubscription?.cancelAtPeriodEnd ? (
                  <Button destructive onClick={handleCancel}>
                    Cancel Subscription
                  </Button>
                ) : currentSubscription?.cancelAtPeriodEnd ? (
                  <Button onClick={handleReactivate}>
                    Reactivate Subscription
                  </Button>
                ) : null}
              </div>
            </Card.Section>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card title="Available Plans">
            <Card.Section>
              <div style={{ display: 'grid', gap: '16px' }}>
                {plans?.plans?.map((plan: any) => (
                  <Card key={plan.name}>
                    <Card.Section>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                          <Text variant="headingMd" as="h3">{plan.displayName}</Text>
                          <Text variant="bodySm" as="p" color="subdued">{plan.description}</Text>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <Text variant="headingMd" as="p" fontWeight="bold">
                            ${billingCycle === 'monthly' ? plan.monthlyPrice.amount : plan.yearlyPrice.amount}
                            <Text variant="bodySm" as="span" color="subdued">/{billingCycle === 'monthly' ? 'month' : 'year'}</Text>
                          </Text>
                          {billingCycle === 'yearly' && (
                            <Text variant="bodySm" as="p" color="success">
                              Save {plan.yearlyPrice.discount}%
                            </Text>
                          )}
                        </div>
                      </div>

                      <div style={{ marginBottom: '16px' }}>
                        {plan.features.map((feature: any, index: number) => (
                          <div key={index} style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
                            <span style={{ color: feature.included ? '#008060' : '#bf0711', marginRight: '8px' }}>
                              {feature.included ? '✓' : '✗'}
                            </span>
                            <Text variant="bodySm" as="span">{feature.name}</Text>
                          </div>
                        ))}
                      </div>

                      <div style={{ marginBottom: '16px' }}>
                        <Text variant="bodySm" as="span" color="subdued">Limits:</Text>
                        <div style={{ marginTop: '4px' }}>
                          <Text variant="bodySm" as="span">• {plan.limits.maxRefundsPerMonth} refunds/month</Text><br />
                          <Text variant="bodySm" as="span">• {plan.limits.maxFraudChecksPerMonth} fraud checks/month</Text><br />
                          <Text variant="bodySm" as="span">• {plan.limits.maxUsers} users</Text>
                        </div>
                      </div>

                      {currentPlan?.name !== plan.name && (
                        <Button
                          primary
                          fullWidth
                          onClick={() => handleSubscribe(plan.name, billingCycle)}
                          disabled={currentPlan?.name === plan.name}
                        >
                          {currentPlan?.name === plan.name ? 'Current Plan' : 'Upgrade to ' + plan.displayName}
                        </Button>
                      )}
                    </Card.Section>
                  </Card>
                ))}
              </div>
            </Card.Section>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}