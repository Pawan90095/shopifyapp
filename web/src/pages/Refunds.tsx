import { Page, Layout, Card, DataTable, Text, Badge, Button, ButtonGroup, TextField } from '@shopify/polaris';
import { useState } from 'react';
import { useQuery } from 'react-query';
import { api } from '../utils/api';
import { format } from 'date-fns';

export function Refunds() {
  const [selectedTab, setSelectedTab] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: refunds, isLoading, refetch } = useQuery(
    ['refunds', statusFilter, searchTerm],
    () => api.get('/api/refunds', {
      params: {
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: searchTerm || undefined
      }
    }).then(res => res.data)
  );

  const tabs = [
    { id: 'all', content: 'All Refunds' },
    { id: 'pending', content: 'Pending' },
    { id: 'approved', content: 'Approved' },
    { id: 'completed', content: 'Completed' },
    { id: 'rejected', content: 'Rejected' },
  ];

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'low':
        return <Badge status="success">Low Risk</Badge>;
      case 'medium':
        return <Badge status="warning">Medium Risk</Badge>;
      case 'high':
        return <Badge status="critical">High Risk</Badge>;
      default:
        return <Badge>Unknown</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge status="warning">Pending</Badge>;
      case 'approved':
        return <Badge status="info">Approved</Badge>;
      case 'completed':
        return <Badge status="success">Completed</Badge>;
      case 'rejected':
        return <Badge status="critical">Rejected</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const rows = refunds?.refunds?.map((refund: any) => [
    <Text variant="bodyMd" as="span">{refund.customerName}</Text>,
    <Text variant="bodyMd" as="span">{refund.customerEmail}</Text>,
    <Text variant="bodyMd" as="span">${refund.refundAmount.toFixed(2)}</Text>,
    getRiskBadge(refund.fraudRisk),
    getStatusBadge(refund.refundStatus),
    <Text variant="bodyMd" as="span">{format(new Date(refund.processingTime.requestedAt), 'MMM dd, yyyy')}</Text>,
    <ButtonGroup>
      <Button size="slim" onClick={() => handleViewRefund(refund._id)}>View</Button>
      {refund.refundStatus === 'pending' && (
        <>
          <Button size="slim" variant="primary" onClick={() => handleApproveRefund(refund._id)}>
            Approve
          </Button>
          <Button size="slim" destructive onClick={() => handleRejectRefund(refund._id)}>
            Reject
          </Button>
        </>
      )}
    </ButtonGroup>
  ]) || [];

  const handleViewRefund = (id: string) => {
    // Navigate to refund detail page
    console.log('View refund:', id);
  };

  const handleApproveRefund = async (id: string) => {
    try {
      await api.patch(`/api/refunds/${id}/status`, { status: 'approved' });
      refetch();
    } catch (error) {
      console.error('Failed to approve refund:', error);
    }
  };

  const handleRejectRefund = async (id: string) => {
    try {
      await api.patch(`/api/refunds/${id}/status`, { status: 'rejected' });
      refetch();
    } catch (error) {
      console.error('Failed to reject refund:', error);
    }
  };

  return (
    <Page title="Refunds" fullWidth>
      <Layout>
        <Layout.Section>
          <Card>
            <Card.Section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <TextField
                  placeholder="Search refunds..."
                  value={searchTerm}
                  onChange={setSearchTerm}
                  autoComplete="off"
                />
                <ButtonGroup>
                  <Button onClick={() => refetch()}>Refresh</Button>
                  <Button variant="primary">New Refund</Button>
                </ButtonGroup>
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <ButtonGroup segmented>
                  {tabs.map((tab, index) => (
                    <Button
                      key={tab.id}
                      pressed={selectedTab === index}
                      onClick={() => {
                        setSelectedTab(index);
                        setStatusFilter(tab.id);
                      }}
                    >
                      {tab.content}
                    </Button>
                  ))}
                </ButtonGroup>
              </div>

              <DataTable
                columnContentTypes={['text', 'text', 'numeric', 'text', 'text', 'text', 'text']}
                headings={[
                  'Customer Name',
                  'Email',
                  'Amount',
                  'Risk Level',
                  'Status',
                  'Requested Date',
                  'Actions'
                ]}
                rows={rows}
                loading={isLoading}
              />
            </Card.Section>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}