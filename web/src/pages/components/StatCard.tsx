import { Card, Text, Badge } from '@shopify/polaris';

interface StatCardProps {
  title: string;
  value: string | number;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'success' | 'warning' | 'critical' | 'info';
}

export function StatCard({ title, value, trend, color = 'info' }: StatCardProps) {
  return (
    <Card>
      <Text variant="headingSm" as="h3">{title}</Text>
      <Text variant="headingXl" as="p">{value}</Text>
      {trend && (
        <Badge tone={trend.isPositive ? 'success' : 'critical'}>
          {`${trend.isPositive ? '↗' : '↘'} ${trend.value}%`}
        </Badge>
      )}
    </Card>
  );
}