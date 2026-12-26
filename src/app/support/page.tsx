"use client";

import React, { useState, useEffect } from 'react';
import {
  HelpCircle, MessageSquare, ShieldAlert, ChevronDown, ChevronUp,
  Send, Loader2, CheckCircle2, AlertCircle, Phone, Mail
} from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { Skeleton } from '../../components/ui/Skeleton';

interface FaqItem {
  q: string;
  a: string;
}

export default function SupportPage() {
  const [activePanel, setActivePanel] = useState<'faq' | 'ticket' | 'contact'>('ticket');
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [loadingFaqs, setLoadingFaqs] = useState(true);

  const [contactEmail, setContactEmail] = useState('hello@swaddesh.in');
  const [contactPhone, setContactPhone] = useState('+91 98765 43210');

  const [vendorName, setVendorName] = useState('');
  const [vendorEmail, setVendorEmail] = useState('');
  const [vendorPhone, setVendorPhone] = useState('');

  const [subject, setSubject] = useState('');
  const [orderId, setOrderId] = useState('');
  const [priority, setPriority] = useState<'NORMAL' | 'HIGH' | 'URGENT'>('NORMAL');
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdTicketNumber, setCreatedTicketNumber] = useState('');

  useEffect(() => {
    Promise.all([
      fetchApi('/vendor/faqs').catch(() => []),
      fetchApi('/vendor/profile').catch(() => null),
      fetch('/api/site-config').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([faqList, profile, siteCfg]) => {
      if (Array.isArray(faqList)) setFaqs(faqList);
      if (profile) {
        setVendorName(profile.brand_name || profile.business_name || '');
        setVendorEmail(profile.primary_email || profile.email || '');
        setVendorPhone(profile.primary_phone || profile.phone || '');
      }
      if (siteCfg?.navigation) {
        if (siteCfg.navigation.supportEmail) setContactEmail(siteCfg.navigation.supportEmail);
        if (siteCfg.navigation.supportPhone) setContactPhone(siteCfg.navigation.supportPhone);
      }
    }).finally(() => setLoadingFaqs(false));
  }, []);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim() || !vendorEmail.trim()) {
      setError('Please enter your email, subject, and issue description.');
      return;
    }
    setIsSubmitting(true);
    setError('');
    setCreatedTicketNumber('');
    try {
      const res = await fetchApi('/support/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: vendorName || 'Vendor Partner',
          email: vendorEmail.trim(),
          phone: vendorPhone.trim() || undefined,
          category: 'VENDOR_PARTNER',
          category_label: 'Vendor Partner Support',
          subject: subject.trim(),
          order_id: orderId.trim() || undefined,
          priority,
          message: message.trim(),
        }),
      });
      setCreatedTicketNumber(res?.ticketNumber || res?.ticket?.ticket_number || 'Submitted');
      setSubject('');
      setOrderId('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Unable to submit support ticket.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const supportOptions = [
    {
      id: 'faq' as const,
      title: 'Help Center',
      desc: 'Read partner guidelines & FAQs',
      icon: <HelpCircle size={20} color="#ef4444" />,
      iconBg: '#fee2e2',
    },
    {
      id: 'ticket' as const,
      title: 'Raise a Ticket',
      desc: 'Submit a query to SwadDesh CRM',
      icon: <ShieldAlert size={20} color="#f59e0b" />,
      iconBg: '#fef3c7',
    },
    {
      id: 'contact' as const,
      title: 'Contact Us',
      desc: 'Direct phone & email desk',
      icon: <MessageSquare size={20} color="#14b8a6" />,
      iconBg: '#ccfbf1',
    },
  ];

  return (
    <div style={{ padding: '24px', maxWidth: '880px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ textAlign: 'center', marginBottom: '4px' }}>
        <h3 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
          Partner Help &amp; Support
        </h3>
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--royal-text-gray)' }}>
          Get fast resolution on orders, payouts, catalog approvals, or hub pickups.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        {supportOptions.map((item) => {
          const isActive = activePanel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePanel(item.id)}
              className="royal-card"
              style={{
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                cursor: 'pointer',
                textAlign: 'left',
                border: isActive ? '2px solid var(--royal-maroon)' : '1px solid var(--royal-border)',
                background: isActive ? '#fff9f5' : '#fff',
              }}
            >
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: item.iconBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                {item.icon}
              </div>
              <div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>{item.title}</div>
                <div style={{ fontSize: '12.5px', color: 'var(--royal-text-gray)' }}>{item.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {activePanel === 'ticket' && (
        <form onSubmit={handleSubmitTicket} className="royal-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
            Raise a Partner Support Ticket
          </h4>
          {error && (
            <div style={{ padding: '12px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '10px', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <AlertCircle size={16} /> <span>{error}</span>
            </div>
          )}
          {createdTicketNumber && (
            <div style={{ padding: '14px', background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', borderRadius: '10px', fontSize: '13.5px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <CheckCircle2 size={18} />
              <span>
                Ticket <strong>{createdTicketNumber}</strong> created! Our SwadDesh partner team will follow up via email.
              </span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Store / Contact Name</label>
              <input
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="Your store name"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--royal-border)', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Contact Email *</label>
              <input
                type="email"
                required
                value={vendorEmail}
                onChange={(e) => setVendorEmail(e.target.value)}
                placeholder="store@example.com"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--royal-border)', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Phone</label>
              <input
                type="text"
                value={vendorPhone}
                onChange={(e) => setVendorPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--royal-border)', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Pickup delayed or payout query"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--royal-border)', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Order / Sub-Order ID</label>
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Optional"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--royal-border)', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'NORMAL' | 'HIGH' | 'URGENT')}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--royal-border)', background: '#fff' }}
              >
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Message *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe the issue clearly so our ops/finance team can help quickly..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--royal-border)', boxSizing: 'border-box', fontFamily: 'inherit' }}
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-royal-maroon"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px', borderRadius: '10px', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
            >
              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      )}

      {activePanel === 'faq' && (
        <div className="royal-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 style={{ margin: '0 0 4px', fontSize: '17px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
            Vendor Help Center FAQs
          </h4>
          {loadingFaqs ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} width="100%" height="52px" borderRadius="10px" />
              ))}
            </div>
          ) : faqs.length === 0 ? (
            <p style={{ color: 'var(--royal-text-gray)', fontSize: '13.5px' }}>No FAQs published yet. Please raise a ticket above for help.</p>
          ) : (
            faqs.map((f, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx} style={{ border: '1px solid var(--royal-border)', borderRadius: '10px', overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      background: isOpen ? '#fff9f5' : '#fff',
                      border: 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontWeight: 600,
                      fontSize: '14px',
                      color: 'var(--royal-text-dark)',
                    }}
                  >
                    <span>{f.q}</span>
                    {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 16px 14px', fontSize: '13.5px', color: 'var(--royal-text-gray)', lineHeight: 1.5 }}>
                      {f.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activePanel === 'contact' && (
        <div className="royal-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
            SwadDesh Partner Operations Desk
          </h4>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--royal-text-gray)' }}>
            Available Monday–Saturday, 9:00 AM – 7:00 PM IST for urgent dispatch or bank verification queries.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <a
              href={`tel:${contactPhone.replace(/\s+/g, '')}`}
              className="royal-card"
              style={{ padding: '14px 18px', display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'var(--royal-text-dark)', fontWeight: 600 }}
            >
              <Phone size={18} color="var(--royal-maroon)" /> {contactPhone}
            </a>
            <a
              href={`mailto:${contactEmail}`}
              className="royal-card"
              style={{ padding: '14px 18px', display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'var(--royal-text-dark)', fontWeight: 600 }}
            >
              <Mail size={18} color="var(--royal-maroon)" /> {contactEmail}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
