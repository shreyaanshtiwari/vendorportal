"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Search, Filter, ChevronRight, Loader2, Volume2, VolumeX, Bell } from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { Skeleton } from '../../components/ui/Skeleton';
import '../../styles/dashboard.css';

/**
 * Synthesizes an authentic temple brass bell harmonic chime using Web Audio API
 */
function playTempleBellChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // Resonant brass bell frequencies (D5, A5, D6 harmonic stack)
    const harmonics = [587.33, 880.0, 1174.66, 1760.0];
    harmonics.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      // Bell envelope: sharp strike attack, smooth resonant decay
      const initialVol = 0.22 / (idx + 1);
      gain.gain.setValueAtTime(initialVol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 1.8);
    });
  } catch (err) {
    console.warn('Audio chime blocked or unavailable:', err);
  }
}

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState('ALL');
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const prevOrderCountRef = useRef<number | null>(null);

  const TABS = [
    { id: 'ALL', label: 'All' },
    { id: 'PENDING_ACCEPTANCE', label: 'New Orders' },
    { id: 'ACCEPTED', label: 'Preparing' },
    { id: 'READY_FOR_PICKUP', label: 'Ready for Pickup' },
    { id: 'IN_FULFILLMENT', label: 'In Transit' },
    { id: 'DELIVERED', label: 'Delivered' },
    { id: 'CANCELLED', label: 'Cancelled' },
  ];

  // Initialize sound preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem('vendor_order_sound');
      if (saved !== null) {
        setSoundEnabled(saved === 'true');
      }
    } catch {}
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem('vendor_order_sound', String(next));
    } catch {}
    if (next) {
      playTempleBellChime();
    }
  };

  const loadOrders = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const data = await fetchApi('/vendor/orders');
      const list = Array.isArray(data) ? data : [];
      
      // If new orders arrived while viewing, ring chime!
      if (prevOrderCountRef.current !== null && list.length > prevOrderCountRef.current && soundEnabled) {
        playTempleBellChime();
      }
      prevOrderCountRef.current = list.length;
      setOrders(list);
    } catch (err: any) {
      if (!silent) setError(err.message || 'Failed to load orders. Backend API is unreachable.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();

    // Auto-poll every 30 seconds for new incoming orders
    const timer = setInterval(() => {
      loadOrders(true);
    }, 30000);

    return () => clearInterval(timer);
  }, [soundEnabled]);

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'ALL') return true;
    const st = (order.status || '').toUpperCase();
    if (activeTab === 'IN_FULFILLMENT') {
      return ['PICKED_UP', 'HUB_QC_PASSED', 'HANDED_OVER_TO_COURIER', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(st);
    }
    return st === activeTab;
  });

  return (
    <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', paddingBottom: '40px' }}>

      {/* Page Title & Live Audio Bell Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--royal-text-dark)', margin: 0 }}>Orders</h1>
          <p style={{ fontSize: '14px', color: 'var(--royal-text-gray)', margin: '4px 0 0' }}>Manage and fulfill incoming customer orders</p>
        </div>

        {/* Live Audio Bell Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={toggleSound}
            title={soundEnabled ? "Mute order sound chime" : "Enable order sound chime"}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '20px',
              border: soundEnabled ? '1px solid #15803d' : '1px solid #d1d5db',
              background: soundEnabled ? '#f0fdf4' : '#f9fafb',
              color: soundEnabled ? '#15803d' : '#6b7280',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span>{soundEnabled ? "Chime ON" : "Chime OFF"}</span>
          </button>

          <button
            onClick={playTempleBellChime}
            title="Test Temple Brass Bell Sound"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '8px 12px',
              borderRadius: '20px',
              border: '1px solid var(--royal-gold)',
              background: 'white',
              color: 'var(--royal-maroon)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}
          >
            <Bell size={13} />
            <span>Test Sound</span>
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="hide-scrollbar" style={{ display: 'flex', overflowX: 'auto', paddingBottom: '4px', margin: '0 -16px 16px', padding: '0 16px', gap: '8px' }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '8px 16px',
              background: activeTab === tab.id ? 'var(--royal-maroon)' : 'white',
              border: activeTab === tab.id ? 'none' : '1px solid var(--royal-border)',
              borderRadius: '20px',
              color: activeTab === tab.id ? 'white' : 'var(--royal-text-gray)',
              fontWeight: activeTab === tab.id ? 600 : 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: activeTab === tab.id ? '0 4px 10px rgba(139, 29, 65, 0.2)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading & Error States */}
      {isLoading && (
        <div className="orders-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="royal-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Skeleton width="100px" height="18px" style={{ marginBottom: '6px' }} />
              <Skeleton width="140px" height="14px" />
            </div>
          ))}
        </div>
      )}

      {error && !isLoading && (
        <div style={{ padding: '20px', background: '#fee2e2', color: '#b91c1c', borderRadius: '12px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {/* Order List */}
      {!isLoading && !error && (
        <div className="orders-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredOrders.length > 0 ? filteredOrders.map((order) => {
            const st = (order.status || 'PENDING_ACCEPTANCE').toUpperCase();
            const snap = order.shipping_address_snapshot || {};
            const customerName = order.customer_name || snap.recipient_name || snap.full_name || snap.name || order.customer || order.customerName || 'Customer';
            const deliveryLoc = order.delivery_address || [snap.city, snap.state].filter(Boolean).join(', ') || order.location || 'Standard Delivery';
            const orderAmount = order.subtotal_amount ?? order.amount ?? order.totalAmount ?? order.total ?? 0;
            const formattedTime = order.created_at ? new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : (order.time || order.date || '');
            return (
              <div key={order.id} className="royal-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                  <div className="order-id">
                    <h5 style={{ fontSize: '15px', margin: '0 0 4px', fontWeight: 700 }}>#{order.sub_order_number || order.order_number || order.id.substring(0, 8)}</h5>
                    <p style={{ fontSize: '12px', margin: 0, color: 'var(--royal-text-gray)' }}>{formattedTime}</p>
                  </div>
                  <div className="status-badge-container">
                    <span className={`status-badge status-${st.toLowerCase()}`}>
                      {st.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '12px 0', borderTop: '1px dashed var(--royal-border)', borderBottom: '1px dashed var(--royal-border)' }}>
                  <div className="order-customer">
                    <h5 style={{ fontSize: '14px', margin: '0 0 4px' }}>{customerName}</h5>
                    <p style={{ fontSize: '12px', margin: 0, color: 'var(--royal-text-gray)' }}>{deliveryLoc}</p>
                  </div>
                  <div className="order-amount" style={{ textAlign: 'right' }}>
                    <h5 style={{ fontSize: '15px', margin: '0 0 4px', color: 'var(--royal-maroon)' }}>₹{Number(orderAmount).toLocaleString('en-IN')}</h5>
                    <p style={{ fontSize: '12px', margin: 0, color: 'var(--royal-text-gray)' }}>{Array.isArray(order.items) ? order.items.length : (order.items || 0)} items</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
                  <Link href={`/orders/${order.id}`} style={{ textDecoration: 'none', color: 'var(--royal-maroon)', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    Process Order <ChevronRight size={16} />
                  </Link>
                </div>
              </div>
            );
          }) : (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--royal-text-gray)' }}>
              No orders found for this status.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
