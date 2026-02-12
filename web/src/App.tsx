import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Frame, Navigation, TopBar, Toast } from '@shopify/polaris';
import { HomeIcon, OrdersIcon, AnalyticsIcon, SettingsIcon, BillingIcon, UsersIcon } from '@shopify/polaris-icons';
import { AppBridgeProvider } from './components/providers/AppBridgeProvider';
import { Dashboard } from './pages/Dashboard';
import { Refunds } from './pages/Refunds';
import { FraudDetection } from './pages/FraudDetection';
import { Settings } from './pages/Settings';
import { Billing } from './pages/Billing';
import { TeamManagement } from './pages/TeamManagement';
import { Onboarding } from './pages/Onboarding';
import { SubscriptionPlans } from './pages/SubscriptionPlans';
import './App.css';

function AppContent() {
  const [toastActive, setToastActive] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const navigationMarkup = (
    <Navigation location="/">
      <Navigation.Section
        items={[
          {
            url: '/',
            label: 'Dashboard',
            icon: HomeIcon,
            exactMatch: true,
          },
          {
            url: '/refunds',
            label: 'Refunds',
            icon: OrdersIcon,
          },
          {
            url: '/fraud-detection',
            label: 'Fraud Detection',
            icon: AnalyticsIcon,
          },
          {
            url: '/billing',
            label: 'Billing',
            icon: BillingIcon,
          },
          {
            url: '/team',
            label: 'Team',
            icon: UsersIcon,
          },
          {
            url: '/settings',
            label: 'Settings',
            icon: SettingsIcon,
          },
        ]}
      />
    </Navigation>
  );

  const toastMarkup = toastActive ? (
    <Toast
      content={toastMessage}
      onDismiss={() => setToastActive(false)}
      duration={3000}
    />
  ) : null;

  return (
    <Frame
      navigation={navigationMarkup}
    >
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/refunds" element={<Refunds />} />
        <Route path="/fraud-detection" element={<FraudDetection />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/team" element={<TeamManagement />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {toastMarkup}
    </Frame>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppBridgeProvider>
        <AppContent />
      </AppBridgeProvider>
    </BrowserRouter>
  );
}

export default App;