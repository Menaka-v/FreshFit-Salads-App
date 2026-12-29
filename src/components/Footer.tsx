import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#1A3324] text-[#EAF1E7] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#4A7C59] flex items-center justify-center text-white">
                <Leaf className="w-4 h-4" />
              </span>
              <span className="font-display text-xl font-semibold text-white">
                FreshFit Salads
              </span>
            </div>
            <p className="text-sm text-[#C7D6C5] max-w-md leading-relaxed italic font-display">
              &ldquo;Harvested at dawn, layered with care — nourishment that feels as calm as a
              morning walk through the garden.&rdquo;
            </p>
            <p className="text-xs text-[#9BB39A]">
              Freshness is our first priority. 100% transparent nutrition on every bowl.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A8C6A3]">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-[#D7E4D4]">
              <li>
                <Link to="/menu" className="hover:text-white transition-colors">
                  Chef Salad Menu
                </Link>
              </li>
              <li>
                <Link to="/builder" className="hover:text-white transition-colors">
                  Build Your Own Salad
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-white transition-colors">
                  Membership Plans
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A8C6A3]">
              Account
            </h3>
            <ul className="space-y-2 text-sm text-[#D7E4D4]">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign In / Join
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white transition-colors">
                  My Orders
                </Link>
              </li>
              <li>
                <Link to="/member-dashboard" className="hover:text-white transition-colors">
                  Member Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A3BAA1]">
          <p>&copy; {new Date().getFullYear()} FreshFit Salads. Student organic cafe demo project.</p>
          <p>Connected with nature · Demo mode</p>
        </div>
      </div>
    </footer>
  );
}
