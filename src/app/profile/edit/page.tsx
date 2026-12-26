"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User, Phone, Mail, MapPin, Briefcase, Clock, Loader2, Store, Camera, ShieldCheck, Landmark } from 'lucide-react';
import { fetchApi } from '../../../lib/api';
import { Skeleton } from '../../../components/ui/Skeleton';
import { uploadVendorImage } from '../../../lib/upload';
import {
  unwrapProfile,
  getShopName,
  getContactPersonName,
  getVendorAvatarUrl,
  getStoreInitials,
  mergeVendorProfile,
  loadStoredVendorProfile,
  persistVendorProfilePatch,
} from '../../../lib/profile';
import '../../../styles/dashboard.css';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '14px 16px 14px 44px',
  borderRadius: '12px',
  border: '1px solid var(--royal-border)',
  outline: 'none',
  fontSize: '15px',
  color: 'var(--royal-text-dark)',
  background: 'white',
  fontFamily: 'var(--font-jakarta), sans-serif',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontSize: '13px',
  fontWeight: 600,
  color: 'var(--royal-text-gray)',
};

export default function EditProfilePage() {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    shopName: '',
    ownerName: '',
    phone: '',
    email: '',
    address: '',
    panGst: '',
    fssaiLicenseNumber: '',
    bankAccountName: '',
    bankAccountNumber: '',
    bankAccountMasked: '',
    bankIfscCode: '',
    operatingHours: '09:00 AM - 09:00 PM (Mon - Sat)',
    avatarUrl: '',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchApi('/vendor/profile');
        const merged = mergeVendorProfile(unwrapProfile(data), loadStoredVendorProfile());
        setForm({
          shopName: getShopName(merged),
          ownerName: getContactPersonName(merged) || '',
          phone: merged?.phone || '',
          email: merged?.email || '',
          address: merged?.pickup_street_address || merged?.address || '',
          panGst: merged?.gst_number || merged?.pan_gst || merged?.panGst || '',
          fssaiLicenseNumber: merged?.fssai_license_number || merged?.fssaiLicenseNumber || '',
          bankAccountName: merged?.bank_account_name || '',
          bankAccountNumber: '',
          bankAccountMasked: merged?.bank_account_number_masked || '',
          bankIfscCode: merged?.bank_ifsc_code || '',
          operatingHours: merged?.operatingHours || '09:00 AM - 09:00 PM (Mon - Sat)',
          avatarUrl: getVendorAvatarUrl(merged),
        });
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    setError('');
    try {
      const res = await uploadVendorImage({ file, type: 'avatar' });
      if (res.success && res.url) {
        setForm((prev) => ({ ...prev, avatarUrl: res.url! }));
      } else {
        setError(res.error || 'Failed to upload photo.');
      }
    } catch (err: any) {
      setError(err.message || 'Error uploading photo.');
    } finally {
      setIsUploadingAvatar(false);
      if (e.target) e.target.value = '';
    }
  };

  const set = (field: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.shopName.trim()) {
      setError('Store name is required.');
      return;
    }
    if (!form.ownerName.trim()) {
      setError('Contact person name is required.');
      return;
    }

    setIsSaving(true);
    setError('');

    const payload = {
      brand_name: form.shopName.trim(),
      shop_name: form.shopName.trim(),
      owner_name: form.ownerName.trim(),
      primary_phone: form.phone.trim(),
      phone: form.phone.trim(),
      pickup_street_address: form.address.trim(),
      gst_number: form.panGst.trim(),
      pan_gst: form.panGst.trim(),
      fssai_license_number: form.fssaiLicenseNumber.trim(),
      bank_account_name: form.bankAccountName.trim() || undefined,
      bank_ifsc_code: form.bankIfscCode.trim() ? form.bankIfscCode.trim().toUpperCase() : undefined,
      ...(form.bankAccountNumber.trim() ? { bank_account_number: form.bankAccountNumber.trim() } : {}),
      ...(form.avatarUrl
        ? {
            logo_url: form.avatarUrl,
            avatar_url: form.avatarUrl,
          }
        : {}),
    };

    // Never persist raw bank account number into localStorage
    const { bank_account_number: _omitRawBank, ...safeLocalPatch } = payload as any;

    try {
      await fetchApi('/vendor/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      persistVendorProfilePatch(safeLocalPatch);
      router.push('/profile');
    } catch (err: any) {
      setError(err.message || 'Failed to save store profile. Only Store Owners can update store profile details.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto', paddingBottom: '80px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="desktop-only" style={{ marginBottom: '8px' }}>
          <Skeleton width="180px" height="28px" style={{ marginBottom: '8px' }} />
          <Skeleton width="250px" height="14px" />
        </div>
        <div className="royal-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Skeleton width="84px" height="84px" borderRadius="50%" />
            <div style={{ flex: 1 }}>
              <Skeleton width="170px" height="16px" style={{ marginBottom: '8px' }} />
              <Skeleton width="120px" height="12px" />
            </div>
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i}>
              <Skeleton width="110px" height="13px" style={{ marginBottom: '8px' }} />
              <Skeleton width="100%" height="44px" borderRadius="10px" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto', paddingBottom: '80px' }}>
      <div className="desktop-only" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--royal-text-dark)', margin: 0 }}>Edit Profile</h1>
        <p style={{ fontSize: '14px', color: 'var(--royal-text-gray)', margin: '4px 0 0' }}>Update your store and contact details</p>
      </div>

      {error && (
        <div style={{ padding: '14px 16px', background: '#fee2e2', color: '#b91c1c', borderRadius: '12px', marginBottom: '16px', fontSize: '14px' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="royal-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Photo Upload Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', paddingBottom: '16px', borderBottom: '1px solid var(--royal-border)' }}>
          <div style={{ width: '72px', height: '72px', borderRadius: '50%', overflow: 'hidden', position: 'relative', border: '3px solid var(--royal-cream)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', flexShrink: 0, background: '#5C1217' }}>
            {form.avatarUrl ? (
              <img src={form.avatarUrl} alt="Store Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FAF3D6', fontWeight: 800, fontSize: '22px' }}>
                {getStoreInitials({ shopName: form.shopName, ownerName: form.ownerName, email: form.email })}
              </div>
            )}
          </div>
          <div>
            <label style={{ ...labelStyle, display: 'block', marginBottom: '6px' }}>Store Profile Photo / Logo</label>
            <input ref={avatarInputRef} type="file" accept="image/png,image/jpeg,image/jpg,image/webp,image/gif" style={{ display: 'none' }} onChange={handleAvatarUpload} />
            <button
              type="button"
              onClick={() => !isUploadingAvatar && avatarInputRef.current?.click()}
              disabled={isUploadingAvatar}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '10px',
                border: '1px solid var(--royal-border)',
                background: '#FAF6F0',
                color: 'var(--royal-maroon)',
                fontWeight: 600,
                fontSize: '13px',
                cursor: isUploadingAvatar ? 'not-allowed' : 'pointer'
              }}
            >
              {isUploadingAvatar ? (
                <>
                  <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Camera size={16} />
                  <span>Upload New Photo</span>
                </>
              )}
            </button>
          </div>
        </div>

        <Field label="Store Name" icon={<Store size={18} color="var(--royal-text-gray)" />}>
          <input value={form.shopName} onChange={set('shopName')} required style={inputStyle} />
        </Field>

        <Field label="Contact Person" icon={<User size={18} color="var(--royal-text-gray)" />}>
          <input value={form.ownerName} onChange={set('ownerName')} required placeholder="Full name" style={inputStyle} />
        </Field>

        <Field label="Phone Number" icon={<Phone size={18} color="var(--royal-text-gray)" />}>
          <input value={form.phone} onChange={set('phone')} type="tel" style={inputStyle} />
        </Field>

        <Field label="Email Address (Registered — Locked)" icon={<Mail size={18} color="var(--royal-text-gray)" />}>
          <input
            value={form.email}
            readOnly
            disabled
            type="email"
            title="Login email cannot be changed from store settings"
            style={{
              ...inputStyle,
              background: '#f4efe6',
              color: '#6b7280',
              cursor: 'not-allowed',
            }}
          />
        </Field>
        <p style={{ margin: '-12px 0 0', fontSize: '12px', color: '#6E5A53' }}>
          Registered login email is linked to your SwadDesh Auth account and cannot be edited here.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={labelStyle}>Registered Address</label>
          <div style={{ position: 'relative' }}>
            <MapPin size={18} color="var(--royal-text-gray)" style={{ position: 'absolute', left: '14px', top: '16px' }} />
            <textarea
              value={form.address}
              onChange={set('address')}
              rows={3}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
            />
          </div>
        </div>

        <Field label="GSTIN" icon={<Briefcase size={18} color="var(--royal-text-gray)" />}>
          <input value={form.panGst} onChange={set('panGst')} style={inputStyle} />
        </Field>

        <Field label="FSSAI License Number" icon={<ShieldCheck size={18} color="var(--royal-text-gray)" />}>
          <input value={form.fssaiLicenseNumber} onChange={set('fssaiLicenseNumber')} placeholder="14-digit FSSAI License" style={inputStyle} />
        </Field>

        <div style={{ padding: '16px', background: '#fdf8f3', borderRadius: '12px', border: '1px solid var(--royal-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '14px', color: 'var(--royal-text-dark)' }}>
            <Landmark size={16} color="var(--royal-maroon)" /> Payout Bank Details
          </div>
          <Field label="Account Holder Name" icon={<User size={18} color="var(--royal-text-gray)" />}>
            <input value={form.bankAccountName} onChange={set('bankAccountName')} placeholder="Registered beneficiary name" style={inputStyle} />
          </Field>
          <Field label={`Account Number ${form.bankAccountMasked ? `(Saved: ${form.bankAccountMasked})` : ''}`} icon={<Landmark size={18} color="var(--royal-text-gray)" />}>
            <input
              value={form.bankAccountNumber}
              onChange={set('bankAccountNumber')}
              placeholder={form.bankAccountMasked ? 'Leave blank to keep existing account' : 'Enter bank account number'}
              style={inputStyle}
            />
          </Field>
          <Field label="IFSC Code" icon={<Briefcase size={18} color="var(--royal-text-gray)" />}>
            <input value={form.bankIfscCode} onChange={set('bankIfscCode')} placeholder="e.g. SBIN0001234" style={{ ...inputStyle, textTransform: 'uppercase' }} />
          </Field>
        </div>

        <Field label="Operating Hours" icon={<Clock size={18} color="var(--royal-text-gray)" />}>
          <input value={form.operatingHours} onChange={set('operatingHours')} style={inputStyle} />
        </Field>

        <div style={{ display: 'flex', gap: '12px', marginTop: '8px', flexWrap: 'wrap' }}>
          <button
            type="submit"
            disabled={isSaving}
            style={{
              background: 'var(--royal-maroon)',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: isSaving ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isSaving && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
            Save Changes
          </button>
          <Link
            href="/profile"
            style={{
              background: 'white',
              color: 'var(--royal-text-dark)',
              border: '1px solid var(--royal-border)',
              padding: '12px 24px',
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            Cancel
          </Link>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </form>
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <label style={labelStyle}>{label}</label>
      <div style={{ position: 'relative' }}>
        <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', display: 'flex' }}>
          {icon}
        </span>
        {children}
      </div>
    </div>
  );
}
