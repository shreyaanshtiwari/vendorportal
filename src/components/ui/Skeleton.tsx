import React from 'react';
import { RefreshCw } from 'lucide-react';
import '../../styles/layout.css';
import '../../styles/dashboard.css';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  style?: React.CSSProperties;
  className?: string;
}

export function Skeleton({ width, height, borderRadius = '8px', style, className }: SkeletonProps) {
  return (
    <div
      className={`skeleton-loader ${className || ''}`}
      style={{
        width: width || '100%',
        height: height || '20px',
        borderRadius,
        ...style
      }}
    />
  );
}

export function DarkSkeleton({ width, height, borderRadius = '8px', style, className }: SkeletonProps) {
  return (
    <div
      className={`skeleton-loader-dark ${className || ''}`}
      style={{
        width: width || '100%',
        height: height || '20px',
        borderRadius,
        ...style
      }}
    />
  );
}

export function VendorPortalSkeleton() {
  const sidebarItems = [132, 118, 136, 98, 142, 108, 104, 128, 124, 116, 126];

  return (
    <div className="vendor-layout" aria-busy="true" aria-label="Loading SwadDesh Vendor Portal">
      {/* Mobile Header Skeleton */}
      <header className="mobile-header">
        <div className="mobile-header-brand left-aligned" style={{ margin: 0 }}>
          <DarkSkeleton width="136px" height="32px" borderRadius="8px" />
        </div>
        <div className="mobile-header-actions">
          <DarkSkeleton width="24px" height="24px" borderRadius="50%" />
          <DarkSkeleton width="24px" height="24px" borderRadius="50%" />
          <DarkSkeleton width="24px" height="24px" borderRadius="50%" />
        </div>
      </header>

      {/* Desktop Sidebar Skeleton */}
      <aside className="vendor-sidebar">
        <div className="sidebar-brand" style={{ justifyContent: 'center' }}>
          <DarkSkeleton width="176px" height="46px" borderRadius="10px" />
        </div>

        <div className="sidebar-nav" style={{ padding: '10px 20px', gap: '8px' }}>
          {sidebarItems.map((w, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '11px 8px',
                borderRadius: '10px',
                background: idx === 0 ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
              }}
            >
              <DarkSkeleton width="20px" height="20px" borderRadius="6px" style={{ flexShrink: 0 }} />
              <DarkSkeleton width={`${w}px`} height="14px" borderRadius="6px" />
            </div>
          ))}

          <div className="sidebar-bottom" style={{ padding: '20px 4px' }}>
            <div className="support-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <DarkSkeleton width="90px" height="14px" />
              <DarkSkeleton width="140px" height="11px" />
              <DarkSkeleton width="100%" height="36px" borderRadius="6px" />
            </div>
            <DarkSkeleton width="100%" height="42px" borderRadius="12px" style={{ marginTop: '8px' }} />
          </div>
        </div>
      </aside>

      {/* Main Content Workspace Skeleton */}
      <main className="main-content">
        <div className="dashboard-container">
          <div className="dashboard-header">
            <div className="welcome-text" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Skeleton width="240px" height="32px" borderRadius="8px" />
              <Skeleton width="300px" height="16px" borderRadius="6px" style={{ maxWidth: '75vw' }} />
            </div>
            <div className="user-profile">
              <Skeleton width="40px" height="40px" borderRadius="50%" />
              <div className="profile-info">
                <Skeleton width="48px" height="48px" borderRadius="50%" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <Skeleton width="115px" height="16px" borderRadius="6px" />
                  <Skeleton width="84px" height="12px" borderRadius="6px" />
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="stats-container">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="royal-card stat-card" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                  <Skeleton width="48px" height="48px" borderRadius="12px" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Skeleton width="72%" height="13px" style={{ marginBottom: '10px' }} />
                    <Skeleton width="58%" height="26px" style={{ marginBottom: '10px' }} />
                    <Skeleton width="46%" height="11px" />
                  </div>
                </div>
              ))}
            </div>

            <div className="royal-card recent-orders-section">
              <div className="section-header">
                <Skeleton width="150px" height="20px" />
                <Skeleton width="68px" height="14px" />
              </div>
              <div className="orders-list">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingBottom: '14px', borderBottom: row < 4 ? '1px solid var(--royal-border)' : 'none' }}>
                    <div style={{ flex: 1 }}>
                      <Skeleton width="58%" height="15px" style={{ marginBottom: '6px' }} />
                      <Skeleton width="38%" height="12px" />
                    </div>
                    <div style={{ flex: 0.7 }}>
                      <Skeleton width="75%" height="14px" style={{ marginBottom: '6px' }} />
                      <Skeleton width="50%" height="11px" />
                    </div>
                    <Skeleton width="74px" height="26px" borderRadius="20px" />
                  </div>
                ))}
              </div>
            </div>

            <div className="royal-card business-overview-section">
              <div className="section-header">
                <Skeleton width="160px" height="20px" />
                <Skeleton width="88px" height="28px" borderRadius="6px" />
              </div>
              <Skeleton width="120px" height="28px" style={{ marginBottom: '8px' }} />
              <Skeleton width="170px" height="12px" style={{ marginBottom: '20px' }} />
              <Skeleton width="100%" height="190px" borderRadius="12px" />
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation Skeleton */}
      <nav className="mobile-bottom-nav">
        <div className="mobile-nav-items">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="mobile-nav-item" style={{ gap: '6px' }}>
              <Skeleton width="42px" height="26px" borderRadius="20px" />
              <Skeleton width="38px" height="10px" borderRadius="4px" />
            </div>
          ))}
        </div>
      </nav>
    </div>
  );
}

interface CloudReconnectStateProps {
  message?: string;
  onRetry?: () => void;
}

export function CloudReconnectState({ message, onRetry }: CloudReconnectStateProps) {
  return (
    <div
      style={{
        padding: '16px 18px',
        background: 'linear-gradient(135deg, #FDF9F1 0%, #F7EFE1 100%)',
        border: '1px solid #E5D4B3',
        borderRadius: '12px',
        color: '#5C1217',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', fontWeight: 600 }}>
        <RefreshCw size={16} color="#B8860B" className="animate-spin" />
        <span>{message || 'Connecting to cloud server. Your data will load automatically...'}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          style={{
            padding: '6px 14px',
            borderRadius: '8px',
            border: '1px solid #5C1217',
            background: '#5C1217',
            color: '#FAF3D6',
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}
