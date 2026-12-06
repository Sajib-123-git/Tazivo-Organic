import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="grid-3">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Leaf size={20} />
              <strong style={{ fontSize: '1.15rem', color: '#ffffff' }}>Tazivo Organic</strong>
            </div>
            <p style={{ margin: 0, fontSize: '0.92rem', color: '#b7d4c1' }}>
              Connecting verified local organic farmers directly with health-conscious households.
              Zero chemical shortcuts, transparent farm origin.
            </p>
          </div>

          <div>
            <h4>Explore</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.92rem' }}>
              <Link to="/shop">Organic Shop</Link>
              <Link to="/categories">Browse Categories</Link>
              <Link to="/about">Our Farm Network</Link>
              <Link to="/contact">Contact Support</Link>
            </div>
          </div>

          <div>
            <h4>Accounts</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.92rem' }}>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Register as Customer or Farmer</Link>
              <Link to="/dashboard">Customer Dashboard</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Tazivo Organic — Farm-to-Consumer Organic Grocery System</span>
          <span>Powered by React + Express + Oracle Database Free 26ai</span>
        </div>
      </div>
    </footer>
  );
}
