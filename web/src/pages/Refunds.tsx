import { Page, Card, Text, Badge, InlineStack, Button, TextField, Select, InlineGrid, Box } from '@shopify/polaris';
import { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';

export function Refunds() {
  const [refunds, setRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'high-risk'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRefunds = async () => {
      try {
        setLoading(true);
        const data = await api.get('/api/refunds');
        setRefunds(Array.isArray(data.refunds) ? data.refunds : []);
      } catch (err: any) {
        setError(err?.message || 'Failed to load refunds');
      } finally {
        setLoading(false);
      }
    };

    fetchRefunds();
  }, []);

  const handleApproveRefund = useCallback(
    async (refundId: string) => {
      try {
        await api.patch(`/api/refunds/${refundId}/status`, { status: 'approved' });
        setRefunds((current) =>
          current.map((r) =>
            r._id === refundId ? { ...r, refundStatus: 'approved' } : r,
          ),
        );
      } catch (err: any) {
        setError(err?.message || 'Failed to approve refund');
      }
    },
    [],
  );

  const handleRejectRefund = useCallback(
    async (refundId: string) => {
      try {
        await api.patch(`/api/refunds/${refundId}/status`, { status: 'rejected' });
        setRefunds((current) =>
          current.map((r) =>
            r._id === refundId ? { ...r, refundStatus: 'rejected' } : r,
          ),
        );
      } catch (err: any) {
        setError(err?.message || 'Failed to reject refund');
      }
    },
    [],
  );

  const handleCreateRefund = useCallback(
    async () => {
      try {
        setCreating(true);
        setError(null);

        const payload = {
          shopifyOrderId: orderId,
          customerEmail,
          customerName: customerEmail,
          customerId: customerEmail,
          refundAmount: parseFloat(amount),
          currency: 'USD',
          refundReason: reason || 'Other',
        };

        const result = await api.post('/api/refunds', payload);

        if (result?.refund) {
          setRefunds((current) => [result.refund, ...current]);
        }

        setOrderId('');
        setCustomerEmail('');
        setAmount('');
        setReason('');
      } catch (err: any) {
        setError(err?.message || 'Failed to create refund');
      } finally {
        setCreating(false);
      }
    },
    [orderId, customerEmail, amount, reason],
  );

  const filteredRefunds = refunds.filter((refund) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'high-risk') {
      return refund.fraudRisk === 'high';
    }
    return refund.refundStatus === statusFilter;
  });

  const statusOptions = [
    { label: 'All statuses', value: 'all' },
    { label: 'Pending', value: 'pending' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
    { label: 'High risk only', value: 'high-risk' },
  ];

  if (loading) {
    return (
      <Page title="Refunds">
        <Card>
          <Text variant="bodyMd" as="p">Loading refunds...</Text>
        </Card>
      </Page>
    );
  }

  return (
    <Page title="Refunds">
      <InlineGrid columns={['oneThird', 'twoThirds']} gap="400">
        <Card>
          <Text variant="headingMd" as="h2">
            Create refund
          </Text>
          <Box paddingBlockStart="400">
            <TextField
              label="Order ID"
              autoComplete="off"
              value={orderId}
              onChange={setOrderId}
            />
            <Box paddingBlockStart="200">
              <TextField
                label="Customer email"
                autoComplete="email"
                value={customerEmail}
                onChange={setCustomerEmail}
              />
            </Box>
            <Box paddingBlockStart="200">
              <TextField
                label="Refund amount (USD)"
                autoComplete="off"
                value={amount}
                onChange={setAmount}
              />
            </Box>
            <Box paddingBlockStart="200">
              <TextField
                label="Reason"
                autoComplete="off"
                value={reason}
                onChange={setReason}
                multiline={2}
              />
            </Box>
            <Box paddingBlockStart="400">
              <Button
                variant="primary"
                loading={creating}
                disabled={!orderId || !customerEmail || !amount}
                onClick={handleCreateRefund}
              >
                Create refund
              </Button>
            </Box>
            {error && (
              <Box paddingBlockStart="200">
                <Text variant="bodyMd" as="p">
                  {error}
                </Text>
              </Box>
            )}
          </Box>
        </Card>
        <Card>
          <InlineStack align="space-between" blockAlign="center">
            <Text variant="headingMd" as="h2">
              Refund list
            </Text>
            <Select
              label="Filter by status"
              labelHidden
              options={statusOptions}
              value={statusFilter}
              onChange={(value) =>
                setStatusFilter(value as 'all' | 'pending' | 'approved' | 'rejected' | 'high-risk')
              }
            />
          </InlineStack>
          <Box paddingBlockStart="200">
            {filteredRefunds.length === 0 ? (
              <Text variant="bodyMd" as="p">
                No refunds to display
              </Text>
            ) : (
              filteredRefunds.map((refund) => (
                <Box
                  key={refund._id}
                  padding="300"
                >
                  <InlineStack align="space-between" blockAlign="center">
                    <Box>
                      <Text variant="headingSm" as="h3">
                        Order #{refund.shopifyOrderId}
                      </Text>
                      <Text variant="bodySm" as="p">
                        {refund.customerEmail} · {refund.refundAmount} {refund.currency}
                      </Text>
                      <Text variant="bodySm" as="p">
                        Reason: {refund.refundReason}
                      </Text>
                    </Box>
                    <InlineStack gap="200" blockAlign="center">
                      {refund.fraudRisk && (
                        <Badge tone={refund.fraudRisk === 'high' ? 'critical' : refund.fraudRisk === 'medium' ? 'warning' : 'success'}>
                          {`Fraud ${refund.fraudRisk} (${(refund.fraudScore || 0).toString()})`}
                        </Badge>
                      )}
                      <Badge>
                        {refund.refundStatus || 'pending'}
                      </Badge>
                      <InlineStack gap="100">
                        <Button
                          variant="primary"
                          disabled={refund.refundStatus === 'approved'}
                          onClick={() => handleApproveRefund(refund._id)}
                        >
                          Approve
                        </Button>
                        <Button
                          tone="critical"
                          disabled={refund.refundStatus === 'rejected'}
                          onClick={() => handleRejectRefund(refund._id)}
                        >
                          Reject
                        </Button>
                      </InlineStack>
                    </InlineStack>
                  </InlineStack>
                </Box>
              ))
            )}
          </Box>
        </Card>
      </InlineGrid>
    </Page>
  );
}
