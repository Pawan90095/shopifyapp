import { ProgressBar, Text } from '@shopify/polaris';

interface FraudScoreChartProps {
  data: {
    highRiskCount?: number;
    mediumRiskCount?: number;
    lowRiskCount?: number;
    totalRefunds?: number;
  };
}

export function FraudScoreChart({ data }: FraudScoreChartProps) {
  const total = data?.totalRefunds || 0;
  const highRisk = data?.highRiskCount || 0;
  const mediumRisk = data?.mediumRiskCount || 0;
  const lowRisk = data?.lowRiskCount || 0;

  const highRiskPercentage = total > 0 ? (highRisk / total) * 100 : 0;
  const mediumRiskPercentage = total > 0 ? (mediumRisk / total) * 100 : 0;
  const lowRiskPercentage = total > 0 ? (lowRisk / total) * 100 : 0;

  return (
    <div>
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
          <Text variant="bodySm" as="span">Low Risk</Text>
          <Text variant="bodySm" as="span">{lowRisk} ({lowRiskPercentage.toFixed(1)}%)</Text>
        </div>
        <ProgressBar progress={lowRiskPercentage} color="success" size="small" />
      </div>
      
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
          <Text variant="bodySm" as="span">Medium Risk</Text>
          <Text variant="bodySm" as="span">{mediumRisk} ({mediumRiskPercentage.toFixed(1)}%)</Text>
        </div>
        <ProgressBar progress={mediumRiskPercentage} color="warning" size="small" />
      </div>
      
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
          <Text variant="bodySm" as="span">High Risk</Text>
          <Text variant="bodySm" as="span">{highRisk} ({highRiskPercentage.toFixed(1)}%)</Text>
        </div>
        <ProgressBar progress={highRiskPercentage} color="critical" size="small" />
      </div>
    </div>
  );
}