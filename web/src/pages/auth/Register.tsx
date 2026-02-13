import { Page, Card, Text, Button, TextField } from '@shopify/polaris';
import { useState } from 'react';

export function Register() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      alert('Registration functionality coming soon!');
    } catch (err) {
      setError('Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page title="Register">
      <Card>
        <Text variant="headingMd" as="h2">Create Your Refund Guard Account</Text>
        
        <form onSubmit={handleSubmit}>
          <TextField
            label="First Name"
            value={formData.firstName}
            onChange={(value) => setFormData({...formData, firstName: value})}
            placeholder="Enter your first name"
            autoComplete="given-name"
          />
          
          <TextField
            label="Last Name"
            value={formData.lastName}
            onChange={(value) => setFormData({...formData, lastName: value})}
            placeholder="Enter your last name"
            autoComplete="family-name"
          />
          
          <TextField
            label="Email"
            type="email"
            value={formData.email}
            onChange={(value) => setFormData({...formData, email: value})}
            placeholder="Enter your email"
            autoComplete="email"
          />
          
          <TextField
            label="Password"
            type="password"
            value={formData.password}
            onChange={(value) => setFormData({...formData, password: value})}
            placeholder="Enter your password"
            autoComplete="new-password"
          />
          
          <TextField
            label="Confirm Password"
            type="password"
            value={formData.confirmPassword}
            onChange={(value) => setFormData({...formData, confirmPassword: value})}
            placeholder="Confirm your password"
            autoComplete="new-password"
          />
          
          <Button variant="primary" submit loading={loading}>
            Create Account
          </Button>
        </form>
      </Card>
    </Page>
  );
}