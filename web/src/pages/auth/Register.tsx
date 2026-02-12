import React, { useState } from 'react';
import { Page, Card, FormLayout, TextField, Button, Banner, Link } from '@shopify/polaris';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessName: '',
    shopDomain: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field: string) => (value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        businessName: formData.businessName,
        shopDomain: formData.shopDomain
      });
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      backgroundColor: '#f6f6f7'
    }}>
      <div style={{ width: '100%', maxWidth: '500px', padding: '20px' }}>
        <Card title="Create Your Refund Guard Account">
          <Card.Section>
            {error && (
              <Banner status="critical" onDismiss={() => setError('')}>
                {error}
              </Banner>
            )}
            <form onSubmit={handleSubmit}>
              <FormLayout>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <TextField
                    label="First Name"
                    value={formData.firstName}
                    onChange={handleChange('firstName')}
                    placeholder="Enter your first name"
                    autoComplete="given-name"
                    required
                  />
                  <TextField
                    label="Last Name"
                    value={formData.lastName}
                    onChange={handleChange('lastName')}
                    placeholder="Enter your last name"
                    autoComplete="family-name"
                    required
                  />
                </div>
                <TextField
                  type="email"
                  label="Email"
                  value={formData.email}
                  onChange={handleChange('email')}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
                <TextField
                  label="Business Name"
                  value={formData.businessName}
                  onChange={handleChange('businessName')}
                  placeholder="Enter your business name"
                  required
                />
                <TextField
                  label="Shopify Store Domain"
                  value={formData.shopDomain}
                  onChange={handleChange('shopDomain')}
                  placeholder="your-store.myshopify.com"
                  helpText="Enter your Shopify store domain"
                  required
                />
                <TextField
                  type="password"
                  label="Password"
                  value={formData.password}
                  onChange={handleChange('password')}
                  placeholder="Enter your password"
                  autoComplete="new-password"
                  helpText="Must be at least 8 characters"
                  required
                />
                <TextField
                  type="password"
                  label="Confirm Password"
                  value={formData.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  required
                />
                <Button
                  submit
                  fullWidth
                  primary
                  loading={loading}
                  disabled={!formData.firstName || !formData.lastName || !formData.email || !formData.password || !formData.confirmPassword || !formData.businessName || !formData.shopDomain}
                >
                  Create Account
                </Button>
              </FormLayout>
            </form>
          </Card.Section>
          <Card.Section subdued>
            <p style={{ textAlign: 'center', margin: 0 }}>
              Already have an account?{' '}
              <Link onClick={() => navigate('/login')}>
                Login here
              </Link>
            </p>
          </Card.Section>
        </Card>
      </div>
    </div>
  );
}