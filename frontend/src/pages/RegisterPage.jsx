import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/apiClient';
import AlertBanner from '../components/common/AlertBanner';

export default function RegisterPage() {
  const { signupCustomer, signupFarmer } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('CUSTOMER');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    farmName: '',
    farmLocation: '',
    certificationNo: '',
    certificationBody: '',
    bio: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (role === 'FARMER') {
        await signupFarmer({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          password: form.password,
          farmName: form.farmName,
          farmLocation: form.farmLocation,
          certificationNo: form.certificationNo,
          certificationBody: form.certificationBody,
          bio: form.bio,
        });
      } else {
        await signupCustomer({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          password: form.password,
        });
      }
      navigate(role === 'FARMER' ? '/farmer/dashboard' : '/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 580 }}>
        <div className="card card-body" style={{ padding: '2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <h1 style={{ fontSize: '1.85rem', marginBottom: '0.35rem', color: 'var(--green-900)' }}>
              Create Your Tazivo Organic Account
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Register as a Customer to shop fresh organic food, or as a Farmer to supply your harvest
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.35rem' }}>
            <button
              type="button"
              className={`btn ${role === 'CUSTOMER' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setRole('CUSTOMER')}
            >
              <UserPlus size={16} /> Customer
            </button>
            <button
              type="button"
              className={`btn ${role === 'FARMER' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setRole('FARMER')}
            >
              <Sprout size={16} /> Farmer / Supplier
            </button>
          </div>

          <AlertBanner type="error" message={error} />

          <form onSubmit={handleSubmit}>
            <div className="grid-2" style={{ gap: '0 1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">Full Name</label>
                <input
                  id="reg-name"
                  className="input"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="Ayesha Rahman"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                <input
                  id="reg-phone"
                  className="input"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+8801711000000"
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: '0 1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">Email Address</label>
                <input
                  id="reg-email"
                  type="email"
                  className="input"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="name@example.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">Password (min 6 chars)</label>
                <input
                  id="reg-password"
                  type="password"
                  className="input"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="Create a strong password"
                />
              </div>
            </div>

            {role === 'FARMER' && (
              <div style={{ background: 'var(--green-50)', padding: '1rem', borderRadius: '10px', marginBottom: '1rem', border: '1px solid var(--border)' }}>
                <strong style={{ display: 'block', marginBottom: '0.75rem', color: 'var(--green-900)' }}>
                  Farm Verification Details
                </strong>

                <div className="grid-2" style={{ gap: '0 1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-farm-name">Farm Name</label>
                    <input
                      id="reg-farm-name"
                      className="input"
                      required
                      value={form.farmName}
                      onChange={(e) => updateField('farmName', e.target.value)}
                      placeholder="Green Valley Agro"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-farm-loc">Farm Location</label>
                    <input
                      id="reg-farm-loc"
                      className="input"
                      required
                      value={form.farmLocation}
                      onChange={(e) => updateField('farmLocation', e.target.value)}
                      placeholder="Bogura, Bangladesh"
                    />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: '0 1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-cert-no">Certification No. (Optional)</label>
                    <input
                      id="reg-cert-no"
                      className="input"
                      value={form.certificationNo}
                      onChange={(e) => updateField('certificationNo', e.target.value)}
                      placeholder="BD-ORG-2026-..."
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-cert-body">Certifying Body (Optional)</label>
                    <input
                      id="reg-cert-body"
                      className="input"
                      value={form.certificationBody}
                      onChange={(e) => updateField('certificationBody', e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="reg-bio">About Your Farm</label>
                  <textarea
                    id="reg-bio"
                    className="textarea"
                    rows={2}
                    value={form.bio}
                    onChange={(e) => updateField('bio', e.target.value)}
                    placeholder="Describe your organic cultivation practices..."
                  />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Creating Account...' : `Register as ${role === 'FARMER' ? 'Farmer' : 'Customer'}`}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.25rem', marginBottom: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--green-700)', fontWeight: 600 }}>
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
