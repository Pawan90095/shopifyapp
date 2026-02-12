import { Card, Text } from '@shopify/polaris';

import { TrendingUpIcon, TrendingDownIcon } from '@shopify/polaris-icons';

interface StatCardProps {
  title: string;
  value: string | number;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'success' | 'warning' | 'critical' | 'highlight';
}

export function StatCard({ title, value, trend, color = 'highlight' }: StatCardProps) {
  const colorMap = {
    success: '#008060',
    warning: '#b98900',
    critical: '#d72c0d',
    highlight: '#5b5fc7'
  };

  return (
    <Card>
      <Card.Section>
        <div style={{ textAlign: 'center' }}>
          <Text variant="headingSm" as="h3" color="subdued">
            {title}
          </Text>
          <div style={{ 
            fontSize: '32px', 
            fontWeight: 'bold', 
            color: colorMap[color],
            margin: '8px 0'
          }}>
            {value}
          </div>
          {trend && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: trend.isPositive ? colorMap.success : colorMap.critical
            }}>
              {trend.isPositive ? <TrendingUpIcon /> : <TrendingDownIcon />}
              <Text variant="bodySm" as="span" color={trend.isPositive ? 'success' : 'critical'}>
                {trend.value}%
              </Text>
            </div>
          )}
        </div>
      </Card.Section>
    </Card>
  );
}