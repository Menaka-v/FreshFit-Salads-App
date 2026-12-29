import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Leaf,
  ShoppingBag,
  User,
  Menu,
  X,
  Crown,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';

export default function Navbar() {
  const { user, membership, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors px-3 py-1.5 rounded-xl ${
      isActive
        ? 'bg-[#E9F1E6] text-[#1D3124] font-semibold'
        : 'text-[#4B5E51] hover:text-[#1D3124] hover:bg-[#F3F6F1]'
    }`;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5ECE1] bg-[#FBF9F4]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 group shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#4A7C59] to-[#7FB069] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Leaf className="w-5 h-5" />
          </span>
          <div className="leading-tight">
            <span className="font-display text-lg font-semibold tracking-tight text-[#1D3124] block">
              FreshFit Salads
            </span>
            <span className="text-[11px] text-[#667B6B] hidden sm:block">
              Connected with nature
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/menu" className={navLinkClass}>
            Menu
          </NavLink>
          <NavLink to="/builder" className={navLinkClass}>
            Build Your Own Salad
          </NavLink>
          <NavLink to="/pricing" className={navLinkClass}>
            Membership
          </NavLink>
          {user && (
            <NavLink to="/orders" className={navLinkClass}>
              My Orders
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#4A7C59]" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {user && membership && membership.status === 'active' && (
            <Link
              to="/member-dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#EEF5EA] to-[#FDF1E4] border border-[#D4E3CE] px-3 py-1 text-xs font-semibold text-[#2E523A] hover:shadow-sm transition-shadow"
            >
              <Crown className="w-3.5 h-3.5 text-[#C67D4E]" />
              <span>{membership.plan.name} Member</span>
            </Link>
          )}

          <Link
            to="/cart"
            aria-label="Shopping cart"
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5D8] bg-white px-3 py-2 text-sm font-medium text-[#1D3124] hover:border-[#4A7C59]/40 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-[#4A7C59]" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#4A7C59] text-white text-[11px] font-semibold tabular-nums">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="hidden md:flex items-center gap-1.5">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5D8] bg-white px-3 py-2 text-sm font-medium text-[#1D3124] hover:border-[#4A7C59]/40 transition-colors"
              >
                <User className="w-4 h-4 text-[#4A7C59]" />
                <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="p-2 rounded-xl text-[#5F7265] hover:text-[#1D3124] hover:bg-[#EFF4ED] transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#6E9E56] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
            >
              Sign In
            </Link>
          )}

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl border border-[#DCE5D8] bg-white text-[#1D3124]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5ECE1] bg-[#FBF9F4] px-4 py-4 space-y-2">
          <Link
            to="/menu"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-medium text-[#1D3124] hover:bg-[#EFF4ED]"
          >
            Menu
          </Link>
          <Link
            to="/builder"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-semibold text-[#3C6949] bg-[#E9F1E6]"
          >
            Build Your Own Salad
          </Link>
          <Link
            to="/pricing"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-medium text-[#1D3124] hover:bg-[#EFF4ED]"
          >
            Membership Plans
          </Link>
          {user && (
            <>
              <Link
                to="/orders"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-[#1D3124] hover:bg-[#EFF4ED]"
              >
                My Orders
              </Link>
              <Link
                to="/member-dashboard"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-[#1D3124] hover:bg-[#EFF4ED]"
              >
                Member Dashboard
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-[#1D3124] hover:bg-[#EFF4ED]"
              >
                Profile & Dietary Preferences
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 rounded-xl text-sm font-medium text-[#1D3124] hover:bg-[#EFF4ED]"
                >
                  Admin Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-[#A44A3F] hover:bg-red-50"
              >
                Sign Out
              </button>
            </>
          )}
          {!user && (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="block text-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#6E9E56] text-sm font-semibold text-white"
            >
              Sign In / Create Account
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
