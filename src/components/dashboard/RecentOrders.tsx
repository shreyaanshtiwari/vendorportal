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
              {orders.map((order) => (
                <div key={order.id} className="order-item">
                  <div className="order-id">
                    <h5>{order.id}</h5>
                    <p>{order.time}</p>
                  </div>
                  <div className="order-customer">
                    <h5>{order.customer}</h5>
                    <p>{order.location}</p>
                  </div>
                  <div className="order-amount">
                    <h5>{order.amount}</h5>
                    <p>{Array.isArray(order.items) ? order.items.length : order.items} items</p>
                  </div>
                  <div className="status-badge-container">
                    <span className={`status-badge status-${(order.status || '').toLowerCase()}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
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

