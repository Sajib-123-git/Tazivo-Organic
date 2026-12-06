import { useEffect, useState } from 'react';
import { Award, Leaf, MapPin, ShieldCheck, Users } from 'lucide-react';
import { fetchApprovedFarmers } from '../services/catalogService';
import { getApiErrorMessage } from '../services/apiClient';
import AlertBanner from '../components/common/AlertBanner';
import Loader from '../components/common/Loader';

export default function AboutPage() {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchApprovedFarmers()
      .then((data) => {
        if (active) setFarmers(data);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Unable to load verified farms.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="section">
      <div className="container">
        <div style={{ maxWidth: 760, marginBottom: '2.5rem' }}>
          <span className="eyebrow">
            <Leaf size={15} /> Our Farm-to-Consumer Mission
          </span>
          <h1 className="section-title">Restoring Trust in Every Organic Basket</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem' }}>
            Tazivo Organic bridges dedicated organic growers and health-conscious families without
            middlemen markups. Every partner farm and product listing undergoes admin verification so
            families receive fresh, chemical-free produce and farmers earn fair value.
          </p>
        </div>

        <div className="grid-3" style={{ marginBottom: '3rem' }}>
          <div className="card card-body">
            <ShieldCheck size={28} color="#2d6a4f" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ fontSize: '1.2rem' }}>Strict Organic Screening</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              New farmer profiles and product submissions remain pending until our administrators
              verify farm location and organic cultivation details.
            </p>
          </div>
          <div className="card card-body">
            <Users size={28} color="#2d6a4f" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ fontSize: '1.2rem' }}>Fair Farmer Margins</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              Producers list harvests directly, manage real-time stock quantities, and see transparent
              order revenue without broker deductions.
            </p>
          </div>
          <div className="card card-body">
            <Award size={28} color="#2d6a4f" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ fontSize: '1.2rem' }}>Verified Buyer Reviews</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              Database-level purchase verification ensures ratings only come from customers whose
              orders have actually been delivered.
            </p>
          </div>
        </div>

        <div className="section-header">
          <div>
            <h2 className="section-title">Verified Partner Farms</h2>
            <p className="section-subtitle">Approved growers currently supplying Tazivo Organic</p>
          </div>
        </div>

        <AlertBanner type="error" message={error} />

        {loading ? (
          <Loader message="Loading verified farm partners..." />
        ) : farmers.length === 0 ? (
          <AlertBanner type="info" message="No approved farms listed yet." />
        ) : (
          <div className="grid-2">
            {farmers.map((farm) => (
              <div key={farm.FARMER_ID} className="card card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h3 style={{ margin: 0, color: 'var(--green-900)' }}>{farm.FARM_NAME}</h3>
                  <span className="badge badge-green">Verified Farm</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                  <MapPin size={15} />
                  <span>{farm.FARM_LOCATION}</span>
                  {farm.CERTIFICATION_NO && <span>• Cert: {farm.CERTIFICATION_NO}</span>}
                </div>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {farm.BIO || 'Certified organic supplier partnering with Tazivo Organic.'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
