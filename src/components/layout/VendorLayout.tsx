"use client";
import { supabase } from '../../lib/supabase';
import { fetchApi } from '../../lib/api';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Truck, 
  Wallet, 
  BarChart2, 
  Star, 
  Store, 
  Bell, 
  HelpCircle, 
  Settings,
  Menu,
  MoreHorizontal,
  ChevronLeft,
  Plus,
  User,
  Search,
  Boxes,
  Users
} from 'lucide-react';
import '../../styles/layout.css';
import { VendorPortalSkeleton } from '../ui/Skeleton';

interface VendorLayoutProps {
  children: React.ReactNode;
}

const VendorLayout: React.FC<VendorLayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [memberRole, setMemberRole] = useState<string>('OWNER');
  const pathname = usePathname();
  const router = useRouter();
  
  const isHome = pathname === '/';
  const isLoginPage = pathname === '/login';
  const isRegisterPage = pathname === '/register';
  const isResetPasswordPage = pathname === '/reset-password';

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const getPageTitle = () => {
    switch (pathname) {
      case '/': 
        return (
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Image src="/logo.png" alt="SwadDesh Logo" width={160} height={52} style={{ objectFit: 'contain', margin: '-8px 0' }} priority />
          </div>
        );
      case '/products': return 'My Products';
      case '/inventory': return 'Inventory & Stock';
      case '/orders': return 'All Orders';
      case '/earnings': return 'Earnings';
      case '/more': return 'More and Options';
      case '/profile': return 'Store Profile';
      default: 
        if (pathname === '/products/add') {
          return 'Add Product';
        }
        if (pathname === '/profile/edit') {
          return 'Edit Profile';
        }
        if (pathname === '/earnings/withdraw') {
          return 'Payouts';
        }
        if (pathname === '/notifications') {
          return 'Notifications';
        }
        if (pathname === '/analytics') {
          return 'Analytics';
        }
        if (pathname === '/support') {
          return 'Support';
        }
        if (pathname === '/reviews') {
          return 'Customer Reviews';
        }
        if (pathname === '/members') {
          return 'Team & Members';
        }
        if (pathname === '/earnings/history') {
          return 'Payment History';
        }
        if (pathname?.startsWith('/orders/')) {
          return 'Order Details';
        }
        return 'SwadDesh';
    }
  };

  React.useEffect(() => {
    const token = localStorage.getItem('vendor_token');
    const vendorId = localStorage.getItem('swaddesh_vendor_id');

    // Skip validation on auth pages
    if (pathname === '/login' || pathname === '/register' || pathname === '/reset-password') {
      setIsAuthenticated(true);
      return;
    }

    // No token or vendor ID at all → go to login
    if (!token || !vendorId) {
      localStorage.removeItem('vendor_token');
      localStorage.removeItem('swaddesh_vendor_id');
      localStorage.removeItem('vendor_profile');
      setIsAuthenticated(false);
      router.push('/login');
      return;
    }

    // Authoritative session & vendor membership verification via Supabase
    let isMounted = true;
    const verifyVendorAccess = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!isMounted) return;

        if (!session?.user) {
          localStorage.removeItem('vendor_token');
          localStorage.removeItem('swaddesh_vendor_id');
          localStorage.removeItem('vendor_profile');
          setIsAuthenticated(false);
          router.push('/login');
          return;
        }

        if (session.access_token) {
          localStorage.setItem('vendor_token', session.access_token);
        }

        const { data: members } = await supabase
          .from('vendor_members')
          .select('vendor_id, member_role, vendor:vendors(*)')
          .eq('user_id', session.user.id);

        if (!isMounted) return;

        if (members && members.length > 0) {
          const vId = members[0].vendor_id;
          const rawRole = String(members[0].member_role || 'STAFF').toUpperCase();
          const joinedVendor: any = Array.isArray(members[0].vendor) ? members[0].vendor[0] : members[0].vendor;
          const vendorStatus = joinedVendor?.status ? String(joinedVendor.status).toUpperCase() : '';

          if (vendorStatus && vendorStatus !== 'ACTIVE') {
            await supabase.auth.signOut();
            localStorage.removeItem('vendor_token');
            localStorage.removeItem('swaddesh_vendor_id');
            localStorage.removeItem('vendor_profile');
            localStorage.removeItem('swaddesh_vendor_role');
            setIsAuthenticated(false);
            router.push('/login');
            return;
          }

          // If RLS hid the vendor record, verify store status strictly through backend /vendor/profile (403 on non-ACTIVE)
          if (!joinedVendor) {
            const profCheck = await fetchApi('/vendor/profile', {
              headers: { Authorization: `Bearer ${session.access_token}` }
            }).catch(() => null);
            if (!isMounted) return;
            if (!profCheck || String(profCheck.status || 'ACTIVE').toUpperCase() !== 'ACTIVE') {
              await supabase.auth.signOut();
              localStorage.removeItem('vendor_token');
              localStorage.removeItem('swaddesh_vendor_id');
              localStorage.removeItem('vendor_profile');
              localStorage.removeItem('swaddesh_vendor_role');
              setIsAuthenticated(false);
              router.push('/login');
              return;
            }
            localStorage.setItem('vendor_profile', JSON.stringify(profCheck));
          } else {
            localStorage.setItem('vendor_profile', JSON.stringify(joinedVendor));
          }

          localStorage.setItem('swaddesh_vendor_id', vId);
          localStorage.setItem('swaddesh_vendor_role', rawRole);
          setMemberRole(rawRole);

          // Client RBAC route gate (mirrors VendorRoleGuard)
          const managerOnlyRoutes = ['/earnings', '/analytics', '/products/add', '/members'];
          const ownerOnlyRoutes = ['/profile/edit'];
          if (rawRole === 'STAFF' && managerOnlyRoutes.some(r => pathname === r || pathname?.startsWith(r + '/'))) {
            router.replace('/');
            return;
          }
          if (rawRole !== 'OWNER' && ownerOnlyRoutes.some(r => pathname === r || pathname?.startsWith(r + '/'))) {
            router.replace('/profile');
            return;
          }

          setIsAuthenticated(true);
        } else {
          // Backend profile check fallback
          const prof = await fetchApi('/vendor/profile', {
            headers: { Authorization: `Bearer ${session.access_token}` }
          }).catch(() => null);

          if (!isMounted) return;

          if (prof && (prof.id || prof.vendor_id)) {
            localStorage.setItem('swaddesh_vendor_id', prof.id || prof.vendor_id);
            localStorage.setItem('vendor_profile', JSON.stringify(prof));
            setIsAuthenticated(true);
          } else {
            // Not registered as vendor! Sign out and redirect to login
            await supabase.auth.signOut();
            localStorage.removeItem('vendor_token');
            localStorage.removeItem('swaddesh_vendor_id');
            localStorage.removeItem('vendor_profile');
            setIsAuthenticated(false);
            router.push('/login');
          }
        }
      } catch (err) {
        if (isMounted) {
          const storedVId = localStorage.getItem('swaddesh_vendor_id');
          if (storedVId) {
            setIsAuthenticated(true);
          } else {
            router.push('/login');
          }
        }
      }
    };

    verifyVendorAccess();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession?.access_token) {
        localStorage.setItem('vendor_token', nextSession.access_token);
      } else if (!isLoginPage && !isRegisterPage) {
        localStorage.removeItem('vendor_token');
        localStorage.removeItem('swaddesh_vendor_id');
        localStorage.removeItem('vendor_profile');
        localStorage.removeItem('swaddesh_vendor_role');
        router.push('/login');
      }
    });

    const loadUnreadCount = async () => {
      try {
        const notifData = await fetchApi('/vendor/notifications');
        const list = Array.isArray(notifData) ? notifData : (notifData?.notifications || []);
        const unread = list.filter((n: any) => !n.is_read).length;
        if (isMounted) setUnreadCount(unread);
      } catch {}
    };
    loadUnreadCount();

    const handleUpdate = () => loadUnreadCount();
    window.addEventListener('vendor-notifications-updated', handleUpdate);

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
      window.removeEventListener('vendor-notifications-updated', handleUpdate);
    };
  }, [pathname, router]);

  // Don't render layout elements for auth pages
  if (isLoginPage || isRegisterPage || isResetPasswordPage) {
    return <>{children}</>;
  }

  // Show full layout skeleton while auth check completes (e.g. during hard refresh Ctrl+Shift+R)
  if (isAuthenticated === null && pathname !== '/login' && pathname !== '/register' && pathname !== '/reset-password') {
    return <VendorPortalSkeleton />;
  }

  return (
    <div className="vendor-layout">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={toggleSidebar}></div>
      )}

      {/* Mobile Header */}
      <header className="mobile-header">
        {!isHome && (
          <button className="menu-btn" onClick={() => router.back()}>
            <ChevronLeft size={24} color="white" />
          </button>
        )}
        <div className="mobile-header-brand left-aligned" style={isHome ? { margin: '0 0 0 -32px' } : {}}>
          {getPageTitle()}
        </div>
        <div className="mobile-header-actions">
          {pathname === '/products' ? (
            <Link href="/products/add" style={{ 
              background: 'transparent', 
              border: '1px solid var(--royal-gold)', 
              borderRadius: '50%', 
              width: '32px', 
              height: '32px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'var(--royal-gold)',
              cursor: 'pointer',
              textDecoration: 'none'
            }}>
              <Plus size={18} />
            </Link>
          ) : (
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <Link href="/products" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }} title="Browse Products">
                <Search color="white" size={24} />
              </Link>
              <Link href="/profile" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                <User color="white" size={24} />
              </Link>
              <Link href="/notifications" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Bell color="white" size={24} />
                  {unreadCount > 0 && (
                    <span style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      minWidth: '17px',
                      height: '17px',
                      background: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '10px',
                      fontWeight: 800,
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                      border: '2px solid var(--royal-maroon)',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
                    }}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </div>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Desktop & Mobile Sidebar */}
      <aside className={`vendor-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand" style={{ justifyContent: 'center' }}>
          <Image src="/logo.png" alt="SwadDesh Logo" width={220} height={75} style={{ objectFit: 'contain', margin: '-12px 0' }} priority />
        </div>

        <nav className="sidebar-nav">
          <Link href="/" className={`nav-item ${pathname === '/' ? 'active' : ''}`}>
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link href="/products" className={`nav-item ${pathname === '/products' ? 'active' : ''}`}>
            <Package size={20} />
            My Products
          </Link>
          <Link href="/inventory" className={`nav-item ${pathname === '/inventory' ? 'active' : ''}`}>
            <Boxes size={20} />
            Inventory & Stock
          </Link>
          <Link href="/orders" className={`nav-item ${pathname === '/orders' ? 'active' : ''}`}>
            <ShoppingCart size={20} />
            Orders
          </Link>

          {memberRole !== 'STAFF' && (
            <>
              <Link href="/earnings" className={`nav-item ${pathname === '/earnings' ? 'active' : ''}`}>
                <Wallet size={20} />
                Payouts & Earnings
              </Link>
              <Link href="/analytics" className={`nav-item ${pathname === '/analytics' ? 'active' : ''}`}>
                <BarChart2 size={20} />
                Analytics
              </Link>
            </>
          )}
          <Link href="/reviews" className={`nav-item ${pathname === '/reviews' ? 'active' : ''}`}>
            <Star size={20} />
            Reviews
          </Link>
          {memberRole !== 'STAFF' && (
            <Link href="/members" className={`nav-item ${pathname === '/members' ? 'active' : ''}`}>
              <Users size={20} />
              Team &amp; Members
            </Link>
          )}
          <Link href="/profile" className={`nav-item ${pathname?.startsWith('/profile') ? 'active' : ''}`}>
            <Store size={20} />
            Store Profile
          </Link>
          <Link href="/notifications" className={`nav-item ${pathname === '/notifications' ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Bell size={20} />
              Notifications
            </div>
            {unreadCount > 0 && (
              <span style={{
                background: '#DC2626',
                color: '#FFF',
                fontSize: '10.5px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '12px',
                marginLeft: 'auto'
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          <Link href="/more" className={`nav-item ${pathname === '/more' ? 'active' : ''}`}>
            <MoreHorizontal size={20} />
            More & Options
          </Link>

          <div className="sidebar-bottom">
            <div className="support-card">
              <p>Need Help?</p>
              <span>We're here to assist you</span>
              <button className="support-btn" onClick={() => router.push('/support')}>Contact Support</button>
            </div>
            
            <button 
              onClick={async () => {
                await supabase.auth.signOut();
                localStorage.removeItem('vendor_token');
                localStorage.removeItem('vendor_profile');
                localStorage.removeItem('swaddesh_vendor_id');
                router.push('/login');
              }}
              style={{
                marginTop: '16px',
                width: '100%',
                padding: '12px',
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                border: 'none',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'var(--royal-transition)'
              }}
            >
              <User size={18} /> Logout
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <div className="mobile-nav-items">
          <Link href="/" onClick={() => setIsSidebarOpen(false)} className={`mobile-nav-item ${pathname === '/' || pathname === '/notifications' ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <LayoutDashboard size={22} strokeWidth={pathname === '/' || pathname === '/notifications' ? 2.5 : 2} />
            </div>
            Home
          </Link>
          <Link href="/products" onClick={() => setIsSidebarOpen(false)} className={`mobile-nav-item ${pathname?.startsWith('/products') ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <Package size={22} strokeWidth={pathname?.startsWith('/products') ? 2.5 : 2} />
            </div>
            Products
          </Link>
          <Link href="/orders" onClick={() => setIsSidebarOpen(false)} className={`mobile-nav-item ${pathname?.startsWith('/orders') ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <ShoppingCart size={22} strokeWidth={pathname?.startsWith('/orders') ? 2.5 : 2} />
            </div>
            Orders
          </Link>
          <Link href="/earnings" onClick={() => setIsSidebarOpen(false)} className={`mobile-nav-item ${pathname?.startsWith('/earnings') ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <Wallet size={22} strokeWidth={pathname?.startsWith('/earnings') ? 2.5 : 2} />
            </div>
            Earnings
          </Link>
          <Link href="/more" onClick={() => setIsSidebarOpen(false)} className={`mobile-nav-item ${pathname?.startsWith('/more') ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <MoreHorizontal size={22} strokeWidth={pathname?.startsWith('/more') ? 2.5 : 2} />
            </div>
            More
          </Link>
        </div>
      </nav>
    </div>
  );
};

export default VendorLayout;
