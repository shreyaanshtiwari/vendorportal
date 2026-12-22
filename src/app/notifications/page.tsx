"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Star, 
  Banknote, 
  Package, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  CheckCheck, 
  ArrowLeft,
  Bell,
  Sparkles
} from 'lucide-react';
import { fetchApi } from '../../lib/api';
import '../../styles/dashboard.css';
import { Skeleton } from '../../components/ui/Skeleton';

const iconMap: Record<string, { icon: React.ReactNode; color: string }> = {
  star: { icon: <Star size={20} color="#f59e0b" />, color: '#f59e0b' },
  banknote: { icon: <Banknote size={20} color="#10b981" />, color: '#10b981' },
  package: { icon: <Package size={20} color="#f59e0b" />, color: '#f59e0b' },
  alert: { icon: <AlertTriangle size={20} color="#ef4444" />, color: '#ef4444' },
  check: { icon: <CheckCircle2 size={20} color="#10b981" />, color: '#10b981' },
  clock: { icon: <Clock size={20} color="#f59e0b" />, color: '#f59e0b' },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [markingAll, setMarkingAll] = useState(false);

  const loadData = async () => {
    try {
      const data = await fetchApi('/vendor/notifications');
      const list = Array.isArray(data) ? data : (data?.notifications || []);
      setNotifications(list);
    } catch (err: any) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkAsRead = async (notifId: string) => {
    // Optimistic UI update
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, is_read: true } : n));
    try {
      await fetchApi('/vendor/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ id: notifId })
      });
      window.dispatchEvent(new CustomEvent('vendor-notifications-updated'));
    } catch (e) {
      console.warn('Failed to persist mark as read:', e);
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    // Optimistic UI update
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    try {
      await fetchApi('/vendor/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ markAllRead: true })
      });
      window.dispatchEvent(new CustomEvent('vendor-notifications-updated'));
    } catch (e) {
      console.warn('Failed to persist mark all read:', e);
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const displayedNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.is_read)
    : notifications;

  if (isLoading) {
    return (
      <div style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', padding: '20px 16px 60px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <Skeleton width="180px" height="28px" />
          <Skeleton width="120px" height="36px" borderRadius="10px" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={{ 
              display: 'flex', 
              gap: '16px', 
              padding: '16px 20px', 
              borderRadius: '16px', 
              background: '#FFF', 
              border: '1.5px solid var(--royal-border)' 
            }}>
              <Skeleton width="48px" height="48px" borderRadius="14px" />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <Skeleton width="180px" height="18px" />
                <Skeleton width="75%" height="14px" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '20px 24px', background: '#fee2e2', color: '#b91c1c', borderRadius: '16px', border: '1px solid #fecaca' }}>
        <h3 style={{ margin: '0 0 6px', fontWeight: 700 }}>Unable to load notifications</h3>
        <p style={{ margin: 0, fontSize: '14px' }}>{error}</p>
        <button 
          onClick={loadData}
          style={{ marginTop: '12px', padding: '8px 16px', background: '#b91c1c', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', padding: '16px 16px 60px' }}>
      
      {/* Top Header & Actions */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        flexWrap: 'wrap', 
        gap: '16px', 
        marginBottom: '20px' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link 
            href="/" 
            className="mobile-only"
            style={{ 
              color: 'var(--royal-text-dark)', 
              display: 'flex', 
              alignItems: 'center', 
              textDecoration: 'none', 
              padding: '6px', 
              borderRadius: '8px',
              background: '#F5EBE1' 
            }}
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 style={{ 
              fontSize: '24px', 
              fontWeight: 800, 
              color: 'var(--royal-text-dark)', 
              margin: 0, 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px' 
            }}>
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span style={{ 
                  fontSize: '12px', 
                  fontWeight: 700, 
                  background: '#DC2626', 
                  color: '#FFFFFF', 
                  padding: '2px 8px', 
                  borderRadius: '12px' 
                }}>
                  {unreadCount} new
                </span>
              )}
            </h1>
            <p style={{ fontSize: '13.5px', color: 'var(--royal-text-gray)', margin: '4px 0 0' }}>
              Real-time updates regarding product approvals, customer orders, and payouts
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            disabled={markingAll}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '10px',
              border: '1.5px solid var(--royal-border)',
              background: '#FFFFFF',
              color: 'var(--royal-text-dark)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: markingAll ? 'wait' : 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
            }}
          >
            <CheckCheck size={16} color="#10b981" />
            <span>{markingAll ? 'Updating...' : 'Mark all as read'}</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
        <button
          onClick={() => setFilter('all')}
          style={{
            padding: '7px 16px',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            border: filter === 'all' ? '1.5px solid var(--royal-maroon)' : '1px solid var(--royal-border)',
            background: filter === 'all' ? 'var(--royal-maroon)' : '#FFFFFF',
            color: filter === 'all' ? '#FFFFFF' : 'var(--royal-text-dark)',
            transition: 'all 0.15s'
          }}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('unread')}
          style={{
            padding: '7px 16px',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            border: filter === 'unread' ? '1.5px solid var(--royal-maroon)' : '1px solid var(--royal-border)',
            background: filter === 'unread' ? 'var(--royal-maroon)' : '#FFFFFF',
            color: filter === 'unread' ? '#FFFFFF' : 'var(--royal-text-dark)',
            transition: 'all 0.15s'
          }}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {displayedNotifications.map((notif: any) => {
          const iconInfo = iconMap[notif.iconType] || iconMap.check;
          const isUnread = !notif.is_read;

          return (
            <div
              key={notif.id}
              onClick={() => isUnread && handleMarkAsRead(notif.id)}
              style={{
                display: 'flex',
                gap: '16px',
                padding: '16px 18px',
                borderRadius: '16px',
                background: isUnread ? '#FFFDF8' : '#FFFFFF',
                border: isUnread ? '1.5px solid #D49B35' : '1px solid var(--royal-border)',
                borderLeft: isUnread ? '5px solid #5C1217' : '1px solid var(--royal-border)',
                boxShadow: isUnread ? '0 4px 16px rgba(92,18,23,0.06)' : '0 1px 4px rgba(0,0,0,0.02)',
                alignItems: 'flex-start',
                cursor: isUnread ? 'pointer' : 'default',
                transition: 'all 0.2s ease',
                position: 'relative'
              }}
            >
              {/* Icon Container */}
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '14px',
                background: notif.iconBg || (notif.type === 'success' ? '#d1fae5' : '#fef3c7'),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {iconInfo.icon}
              </div>

              {/* Text Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '3px' }}>
                  <h3 style={{ 
                    margin: 0, 
                    fontSize: '15px', 
                    fontWeight: isUnread ? 800 : 600, 
                    color: isUnread ? 'var(--royal-maroon)' : 'var(--royal-text-dark)' 
                  }}>
                    {notif.title}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--royal-text-gray)', whiteSpace: 'nowrap' }}>
                      {notif.time || 'Recently'}
                    </span>
                    {isUnread && (
                      <span style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: '#DC2626',
                        display: 'inline-block'
                      }} />
                    )}
                  </div>
                </div>

                <p style={{ 
                  margin: 0, 
                  fontSize: '13.5px', 
                  color: isUnread ? '#2A1713' : 'var(--royal-text-gray)', 
                  lineHeight: 1.5 
                }}>
                  {notif.desc}
                </p>

                {notif.product_id && (
                  <div style={{ marginTop: '8px' }}>
                    <Link
                      href="/products"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: 'var(--royal-maroon)',
                        textDecoration: 'none'
                      }}
                    >
                      <span>View in My Products</span>
                      <span>→</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {displayedNotifications.length === 0 && (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px 20px', 
            background: '#FFFFFF', 
            borderRadius: '18px', 
            border: '1.5px dashed var(--royal-border)' 
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: '#F5EBE1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px'
            }}>
              <Bell size={24} color="#8C7A70" />
            </div>
            <h3 style={{ margin: '0 0 4px', fontSize: '17px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--royal-text-gray)', maxWidth: '420px', marginInline: 'auto' }}>
              Whenever the admin team reviews your items or customers place orders, live updates will appear right here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
