"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronRight, Megaphone, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { Skeleton } from '../ui/Skeleton';

interface AnnouncementItem {
  id: string;
  title: string;
  desc: string;
  type?: string;
  ctaLabel?: string;
  ctaLink?: string;
}

const Announcements = () => {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchApi('/vendor/announcements')
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data)) {
          setItems(data.slice(0, 3));
        } else {
          setItems([]);
        }
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const getIcon = (type?: string) => {
    if (type === 'payout') {
      return (
        <div className="announcement-icon-bg" style={{ background: '#d1fae5', color: '#059669' }}>
          <CheckCircle2 size={18} />
        </div>
      );
    }
    if (type === 'operations') {
      return (
        <div className="announcement-icon-bg" style={{ background: '#fef3c7', color: '#d97706' }}>
          <Clock size={18} />
        </div>
      );
    }
    return (
      <div className="announcement-icon-bg" style={{ background: '#fce7f3', color: '#be185d' }}>
        <Sparkles size={18} />
      </div>
    );
  };

  return (
    <div className="royal-card announcements-section">
      <div className="announcements-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Megaphone size={16} color="var(--royal-maroon)" />
          <h3>Announcements</h3>
        </div>
        <Link href="/notifications" className="view-all-link">
          View All <ChevronRight size={14} />
        </Link>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
          <Skeleton width="100%" height="58px" borderRadius="10px" />
          <Skeleton width="100%" height="58px" borderRadius="10px" />
        </div>
      ) : items.length === 0 ? (
        <p style={{ margin: '12px 0 0', fontSize: '13px', color: 'var(--royal-text-gray)' }}>
          No active store announcements right now. Check Notifications for recent order and catalog alerts.
        </p>
      ) : (
        <div className="announcements-list">
          {items.map((item) => (
            <div key={item.id || item.title} className="announcement-item">
              {getIcon(item.type)}
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontWeight: 600, fontSize: '13.5px', color: 'var(--royal-text-dark)' }}>
                  {item.title}
                </p>
                <p className="announcement-desc" style={{ margin: '2px 0 0' }}>
                  {item.desc}
                  {item.ctaLink && (
                    <>
                      {' '}
                      <Link href={item.ctaLink} style={{ color: 'var(--royal-maroon)', fontWeight: 600, textDecoration: 'underline' }}>
                        {item.ctaLabel || 'Open'}
                      </Link>
                    </>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Announcements;
