"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { fetchApi } from '../../lib/api';
import { Skeleton, CloudReconnectState } from '../ui/Skeleton';

const RecentOrders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchApi('/vendor/orders');
      setOrders((data || []).slice(0, 5));
    } catch (err: any) {
      setError(err.message || 'Server is waking up. Please retry.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    const handleAwake = () => loadOrders();
    window.addEventListener('server-awake', handleAwake);
    return () => window.removeEventListener('server-awake', handleAwake);
  }, [loadOrders]);

  return (
    <div className="royal-card recent-orders-section">
      <div className="section-header">
        <h3>Recent Orders</h3>
        <Link href="/orders" className="view-all">View All Orders</Link>
      </div>

      {isLoading && (
        <div className="orders-list">
          {[1, 2, 3].map((i) => (
            <div key={i} className="order-item" style={{ borderBottom: '1px solid var(--royal-border)' }}>
              <div style={{ flex: 1 }}><Skeleton width="70%" height="16px" style={{ marginBottom: '6px' }}/><Skeleton width="50%" height="12px" /></div>
              <div style={{ flex: 1 }}><Skeleton width="60%" height="16px" style={{ marginBottom: '6px' }}/><Skeleton width="80%" height="12px" /></div>
              <div style={{ flex: 1 }}><Skeleton width="50%" height="16px" style={{ marginBottom: '6px' }}/><Skeleton width="40%" height="12px" /></div>
              <div style={{ flex: 0.5, display: 'flex', justifyContent: 'flex-end' }}><Skeleton width="70px" height="26px" borderRadius="20px" /></div>
            </div>
          ))}
        </div>
      )}

      {error && !isLoading && (
        <CloudReconnectState message={error} onRetry={loadOrders} />
      )}

      {!isLoading && !error && (
        <>
          {orders.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--royal-text-gray)' }}>
              No recent orders found.
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => {
                const snap = order.shipping_address_snapshot || {};
                const customerName = order.customer_name || snap.recipient_name || snap.full_name || order.customer || 'Customer';
                const location = order.delivery_address || [snap.city, snap.state].filter(Boolean).join(', ') || order.location || 'Standard Delivery';
                const amount = order.subtotal_amount ?? order.amount ?? order.totalAmount ?? 0;
                const formattedDate = order.created_at ? new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : (order.time || '');
                return (
                <Link key={order.id} href={`/orders/${order.id}`} className="order-item" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="order-id">
                    <h5>#{order.sub_order_number || order.id?.substring(0, 8)}</h5>
                    <p>{formattedDate}</p>
                  </div>
                  <div className="order-customer">
                    <h5>{customerName}</h5>
                    <p>{location}</p>
                  </div>
                  <div className="order-amount">
                    <h5>₹{Number(amount).toLocaleString('en-IN')}</h5>
                    <p>{Array.isArray(order.items) ? order.items.length : (order.items || 0)} items</p>
                  </div>
                  <div className="status-badge-container">
                    <span className={`status-badge status-${(order.status || '').toLowerCase()}`}>
                      {String(order.status || '').replace(/_/g, ' ')}
                    </span>
                  </div>
                </Link>
                );
              })}
            </div>
          )}
          <Link href="/orders" style={{ textDecoration: 'none', display: 'block' }}>
            <button className="view-all-btn" style={{ width: '100%', cursor: 'pointer' }}>View All Orders</button>
          </Link>
        </>
      )}
    </div>
  );
};

export default RecentOrders;

