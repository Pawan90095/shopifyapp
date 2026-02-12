import React, { useState } from 'react';
import { Page, Card, FormLayout, TextField, Button, Banner, Link } from '@shopify/polaris';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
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
      <div style={{ width: '100%', maxWidth: '400px', padding: '20px' }}>
        <Card title="Login to Refund Guard">
          <Card.Section>
            {error && (
              <Banner status="critical" onDismiss={() => setError('')}>
                {error}
              </Banner>
            )}
            <form onSubmit={handleSubmit}>
              <FormLayout>
                <TextField
                  type="email"
                  label="Email"
                  value={email}
                  onChange={setEmail}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
                <TextField
                  type="password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <Button
                  submit
                  fullWidth
                  primary
                  loading={loading}
                  disabled={!email || !password}
                >
                  Login
                </Button>
              </FormLayout>
            </form>
          </Card.Section>
          <Card.Section subdued>
            <p style={{ textAlign: 'center', margin: 0 }}>
              Don't have an account?{' '}
              <Link onClick={() => navigate('/register')}>
                Sign up here
              </Link>
            </p>
          </Card.Section>
        </Card>
      </div>
    </div>
  );
}