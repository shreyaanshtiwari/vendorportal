'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { fetchApi } from '../../lib/api';
import {
  unwrapProfile,
  mergeVendorProfile,
  loadStoredVendorProfile,
  getShopName,
  getContactPersonName,
  getVendorAvatarUrl,
  getStoreInitials,
} from '../../lib/profile';
import { Skeleton } from '../ui/Skeleton';

const DashboardHeader = () => {
  const [profile, setProfile] = useState<any>(() => loadStoredVendorProfile());
  const [isLoading, setIsLoading] = useState(() => Object.keys(loadStoredVendorProfile()).length === 0);

  const [unreadCount, setUnreadCount] = useState(0);

  const loadProfile = useCallback(async () => {
    try {
      const data = await fetchApi('/vendor/profile');
      if (data) {
        setProfile(mergeVendorProfile(unwrapProfile(data), loadStoredVendorProfile()));
      }
    } catch (err) {
      console.error('Failed to load profile in header:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadUnreadCount = useCallback(async () => {
    try {
      const notifData = await fetchApi('/vendor/notifications');
      const list = Array.isArray(notifData) ? notifData : (notifData?.notifications || []);
      const unread = list.filter((n: any) => !n.is_read).length;
      setUnreadCount(unread);
    } catch {}
  }, []);

  useEffect(() => {
    loadProfile();
    loadUnreadCount();

    const handleUpdate = () => loadUnreadCount();
    const handleAwake = () => {
      loadProfile();
      loadUnreadCount();
    };
    window.addEventListener('vendor-notifications-updated', handleUpdate);
    window.addEventListener('server-awake', handleAwake);
    const interval = setInterval(loadUnreadCount, 60000);

    return () => {
      window.removeEventListener('vendor-notifications-updated', handleUpdate);
      window.removeEventListener('server-awake', handleAwake);
      clearInterval(interval);
    };
  }, [loadProfile, loadUnreadCount]);

  const shopName = getShopName(profile) || 'My Store';
  const greetingName = getContactPersonName(profile) || shopName || 'Vendor';
  const displayId = profile?.primary_email || profile?.email || profile?.primary_phone || profile?.phone || 'Vendor Partner';
  const avatarUrl = getVendorAvatarUrl(profile);

  return (
    <div className="dashboard-header">
      <div className="welcome-text">
        <h1 style={{ color: 'var(--royal-text-dark)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
          Namaste, {isLoading ? <Skeleton width="120px" height="32px" borderRadius="6px" /> : greetingName}! 👏
        </h1>
        <p>Manage your products, orders and grow your business with us.</p>
      </div>
      
      <div className="user-profile">
        <Link href="/notifications" className="notification-bell" style={{ position: 'relative' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6E5A53" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: '#DC2626',
              color: '#FFFFFF',
              fontSize: '10px',
              fontWeight: 800,
              minWidth: '17px',
              height: '17px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px',
              border: '2px solid #FFFFFF',
              boxShadow: '0 2px 6px rgba(220, 38, 38, 0.4)'
            }}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
        
        <Link href="/profile" className="profile-info" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '12px' }}>
          {isLoading ? (
            <Skeleton width="48px" height="48px" borderRadius="50%" />
          ) : avatarUrl ? (
            <img 
              src={avatarUrl} 
              alt={shopName} 
              className="profile-img"
              style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--royal-gold)' }}
            />
          ) : (
            <div
              className="profile-img"
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: '#5C1217',
                color: '#FAF3D6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '16px',
                border: '2px solid var(--royal-gold)',
                flexShrink: 0,
              }}
            >
              {getStoreInitials(profile)}
            </div>
          )}

          <div className="profile-details" style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '100px' }}>
            {isLoading ? (
              <>
                <Skeleton width="110px" height="18px" style={{ marginBottom: '4px' }} />
                <Skeleton width="80px" height="12px" />
              </>
            ) : (
              <>
                <h4 style={{ 
                  margin: 0, 
                  color: '#005662', 
                  fontSize: '16px', 
                  fontWeight: 700, 
                  lineHeight: 1.2,
                  letterSpacing: '-0.2px',
                  fontFamily: 'var(--font-jakarta), sans-serif'
                }}>
                  {shopName}
                </h4>
                <p style={{ margin: 0, color: 'var(--royal-text-gray)', fontSize: '12px', fontWeight: 500 }}>
                  {displayId}
                </p>
              </>
            )}
          </div>

          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6E5A53" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </Link>
      </div>
    </div>
  );
};

export default DashboardHeader;
