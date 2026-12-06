import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, Menu, ShoppingBag, User, LogOut, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={closeMenu}>
          <span className="brand-mark">
            <Leaf size={20} />
          </span>
          <span>Tazivo Organic</span>
        </Link>

        <nav className={`nav-links ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Primary Navigation">
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/shop" className="nav-link" onClick={closeMenu}>
            Shop
          </NavLink>
          <NavLink to="/categories" className="nav-link" onClick={closeMenu}>
            Categories
          </NavLink>
          <NavLink to="/about" className="nav-link" onClick={closeMenu}>
            About Us
          </NavLink>
          <NavLink to="/contact" className="nav-link" onClick={closeMenu}>
            Contact Us
          </NavLink>
          {isAuthenticated && user?.ROLE_NAME === 'CUSTOMER' && (
            <>
              <NavLink to="/orders" className="nav-link" onClick={closeMenu}>
                Orders
              </NavLink>
              <NavLink to="/dashboard" className="nav-link" onClick={closeMenu}>
                Dashboard
              </NavLink>
            </>
          )}
          {isAuthenticated && user?.ROLE_NAME === 'FARMER' && (
            <NavLink to="/farmer/dashboard" className="nav-link" onClick={closeMenu}>
              Farmer Dashboard
            </NavLink>
          )}
          {isAuthenticated && user?.ROLE_NAME === 'ADMIN' && (
            <>
              <NavLink to="/admin/dashboard" className="nav-link" onClick={closeMenu}>
                Admin Console
              </NavLink>
              <NavLink to="/admin/analytics" className="nav-link" onClick={closeMenu}>
                Analytics
              </NavLink>
            </>
          )}

          <div className="nav-auth-mobile">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="btn btn-outline btn-sm" onClick={closeMenu}>
                  <User size={16} />
                  <span>{user?.FULL_NAME?.split(' ')[0]}</span>
                </Link>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline btn-sm" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="nav-actions">
          {(!isAuthenticated || user?.ROLE_NAME === 'CUSTOMER') && (
            <button
              type="button"
              className="btn btn-outline btn-sm cart-trigger"
              onClick={openDrawer}
              aria-label="Open shopping cart"
            >
              <ShoppingBag size={17} />
              <span>Cart</span>
              {itemCount > 0 && <span className="cart-badge">{itemCount}</span>}
            </button>
          )}

          <div className="nav-auth-desktop">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="btn btn-ghost btn-sm" onClick={closeMenu}>
                  <User size={16} />
                  <span>{user?.FULL_NAME?.split(' ')[0]}</span>
                </Link>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout} title="Logout">
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
