"use client";

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Pencil, User, Phone, Mail, MapPin, Briefcase, ShieldCheck, Clock, Camera, Loader2, CheckCircle2, AlertCircle, Landmark } from 'lucide-react';
import { fetchApi } from '../../lib/api';
import '../../styles/dashboard.css';

import { Skeleton } from '../../components/ui/Skeleton';
import {
  unwrapProfile,
  getShopName,
  getContactPersonName,
  getVendorAvatarUrl,
  getVendorBannerUrl,
  getStoreInitials,
  mergeVendorProfile,
  loadStoredVendorProfile,
} from '../../lib/profile';
import { uploadVendorImage } from '../../lib/upload';

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 4500);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    setFeedback(null);
    try {
      const vendorId = profile?.id || profile?.vendor_id || (typeof window !== 'undefined' ? localStorage.getItem('swaddesh_vendor_id') : null);
      const res = await uploadVendorImage({
        file,
        type: 'avatar',
        vendorId: vendorId || undefined,
      });
      if (res.success && res.url) {
        setProfile((prev: any) => ({
          ...prev,
          avatarUrl: res.url,
          logo_url: res.url,
          logoUrl: res.url,
          avatar_url: res.url,
        }));
        setFeedback({ type: 'success', text: 'Profile photo updated successfully!' });
      } else {
        setFeedback({ type: 'error', text: res.error || 'Failed to update photo.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Error uploading photo.' });
    } finally {
      setIsUploadingAvatar(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    setFeedback(null);
    try {
      const vendorId = profile?.id || profile?.vendor_id || (typeof window !== 'undefined' ? localStorage.getItem('swaddesh_vendor_id') : null);
      const res = await uploadVendorImage({
        file,
        type: 'cover',
        vendorId: vendorId || undefined,
      });
      if (res.success && res.url) {
        setProfile((prev: any) => ({
          ...prev,
          bannerUrl: res.url,
          banner_url: res.url,
          coverUrl: res.url,
        }));
        setFeedback({ type: 'success', text: 'Cover photo updated successfully!' });
      } else {
        setFeedback({ type: 'error', text: res.error || 'Failed to update cover.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Error uploading cover.' });
    } finally {
      setIsUploadingCover(false);
      if (e.target) e.target.value = '';
    }
  };

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await fetchApi('/vendor/profile');
        setProfile(mergeVendorProfile(unwrapProfile(data), loadStoredVendorProfile()));
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, []);

  if (isLoading) {
    return (
      <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', paddingBottom: '40px' }}>
        <Skeleton width="100%" height="240px" borderRadius="24px 24px 0 0" />
        <div className="profile-header-container">
          <div className="profile-header-info">
            <div style={{ borderRadius: '50%', border: '4px solid white', overflow: 'hidden', background: 'white' }}>
              <Skeleton width="140px" height="140px" borderRadius="50%" />
            </div>
            <div style={{ paddingBottom: '12px' }}>
              <Skeleton width="200px" height="32px" style={{ marginBottom: '8px' }} />
              <div style={{ display: 'flex', gap: '16px' }}>
                <Skeleton width="120px" height="20px" />
                <Skeleton width="80px" height="20px" borderRadius="12px" />
              </div>
            </div>
          </div>
          <div style={{ paddingBottom: '12px' }}>
            <Skeleton width="140px" height="40px" borderRadius="12px" />
          </div>
        </div>
        <div className="profile-grid" style={{ padding: '0 16px' }}>
          <div className="royal-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <Skeleton width="180px" height="24px" />
            <hr style={{ border: 'none', borderTop: '1px solid var(--royal-border)', margin: 0 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {[1, 2, 3, 4].map(i => (
                <div key={i}>
                  <Skeleton width="100px" height="16px" style={{ marginBottom: '8px' }} />
                  <Skeleton width="100%" height="48px" borderRadius="12px" />
                </div>
              ))}
            </div>
          </div>
          <div className="royal-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <Skeleton width="180px" height="24px" />
            <hr style={{ border: 'none', borderTop: '1px solid var(--royal-border)', margin: 0 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {[1, 2, 3].map(i => (
                <div key={i}>
                  <Skeleton width="100px" height="16px" style={{ marginBottom: '8px' }} />
                  <Skeleton width="100%" height="48px" borderRadius="12px" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px', background: '#fee2e2', color: '#b91c1c', borderRadius: '12px', margin: '20px' }}>
        {error}
      </div>
    );
  }

  return (
    <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', paddingBottom: '40px' }}>
      
      {/* Toast Feedback */}
      {feedback && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 18px',
          borderRadius: '12px',
          marginBottom: '16px',
          fontSize: '14px',
          fontWeight: 600,
          background: feedback.type === 'success' ? '#dcfce7' : '#fee2e2',
          color: feedback.type === 'success' ? '#166534' : '#b91c1c',
          border: `1px solid ${feedback.type === 'success' ? '#86efac' : '#fca5a5'}`,
          boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
        }}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Cover Banner */}
      <div style={{ 
        width: '100%', 
        height: '240px', 
        position: 'relative', 
        borderRadius: '24px 24px 0 0',
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
        background: 'linear-gradient(135deg, #3A0A10 0%, #5C1217 55%, #8C6226 100%)',
      }}>
        {getVendorBannerUrl(profile) ? (
          <>
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              background: 'linear-gradient(135deg, rgba(58,10,16,0.45) 0%, rgba(92,18,23,0.35) 100%)',
              zIndex: 1
            }} />
            <Image 
              src={getVendorBannerUrl(profile)} 
              alt="Cover Image" 
              fill 
              style={{ objectFit: 'cover' }} 
            />
          </>
        ) : (
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(250, 243, 214, 0.72)',
            zIndex: 1,
            gap: '6px',
            pointerEvents: 'none',
          }}>
            <span style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '0.02em', color: '#FAF3D6' }}>
              {getShopName(profile) || 'SwadDesh Artisan Store'}
            </span>
            <span style={{ fontSize: '12.5px', opacity: 0.85 }}>
              Click &quot;Edit Cover&quot; to upload your store banner
            </span>
          </div>
        )}
        
        <input 
          ref={coverInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
          style={{ display: 'none' }}
          onChange={handleCoverChange}
        />

        <button 
          onClick={() => !isUploadingCover && coverInputRef.current?.click()}
          disabled={isUploadingCover}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.4)',
            borderRadius: '12px',
            padding: '8px 16px',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: isUploadingCover ? 'not-allowed' : 'pointer',
            zIndex: 2,
            transition: 'all 0.2s ease'
          }}
        >
          {isUploadingCover ? (
            <>
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Camera size={16} />
              <span>Edit Cover</span>
            </>
          )}
        </button>
      </div>

      {/* Floating Profile Header */}
      <div className="profile-header-container">
        <div className="profile-header-info">
          <div 
            className="profile-avatar" 
            style={{
              borderRadius: '50%', 
              border: '4px solid var(--royal-cream)', 
              overflow: 'hidden', 
              position: 'relative',
              background: 'white',
              boxShadow: '0 8px 25px rgba(0,0,0,0.15)',
              cursor: isUploadingAvatar ? 'not-allowed' : 'pointer',
            }}
            onClick={() => !isUploadingAvatar && avatarInputRef.current?.click()}
            title="Click to edit profile photo"
          >
            <input 
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
              style={{ display: 'none' }}
              onChange={handleAvatarChange}
            />

            {getVendorAvatarUrl(profile) ? (
              <Image 
                src={getVendorAvatarUrl(profile)} 
                alt={getShopName(profile) || "Store Logo"} 
                fill 
                style={{ objectFit: 'cover' }} 
              />
            ) : (
              <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #5C1217 0%, #3A0A10 100%)',
                color: '#FAF3D6',
                fontSize: '38px',
                fontWeight: 800,
                letterSpacing: '0.04em',
                paddingBottom: '14px',
              }}>
                {getStoreInitials(profile)}
              </div>
            )}

            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: isUploadingAvatar ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.6)',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              color: 'white',
              fontSize: '11px',
              fontWeight: 600,
              transition: 'background 0.2s',
            }}>
              {isUploadingAvatar ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Camera size={15} color="white" />
                  <span>Edit</span>
                </>
              )}
            </div>
          </div>

          <div style={{ paddingBottom: '12px' }}>
            <h1 className="profile-title" style={{ margin: '0 0 4px', fontWeight: 800, color: 'var(--royal-text-dark)' }}>{getShopName(profile) || 'Store'}</h1>
            <div className="profile-stats">
              <span style={{ fontSize: '14px', color: 'var(--royal-text-gray)', fontWeight: 500 }}>
                Vendor ID: <strong style={{ color: 'var(--royal-text-dark)', fontFamily: 'monospace' }}>
                  {(profile?.id || profile?.vendor_id) ? String(profile.id || profile.vendor_id).slice(0, 8).toUpperCase() : '—'}
                </strong>
              </span>
              {Number(profile?.rating || profile?.average_rating) > 0 ? (
                <span style={{ fontSize: '14px', color: '#16a34a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', background: '#dcfce7', padding: '2px 8px', borderRadius: '12px' }}>
                  ⭐ {Number(profile.rating || profile.average_rating).toFixed(1)} Rating
                </span>
              ) : (
                <span style={{ fontSize: '13px', color: '#5C1217', fontWeight: 600, background: '#FAF3E8', border: '1px solid #E5D5C5', padding: '2px 10px', borderRadius: '12px' }}>
                  {profile?.status || 'Verified Partner'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ paddingBottom: '12px' }}>
          <Link href="/profile/edit" style={{ 
            background: 'var(--royal-maroon)', 
            color: 'white', 
            border: 'none', 
            padding: '12px 24px', 
            borderRadius: '12px', 
            fontSize: '14px', 
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            textDecoration: 'none',
            boxShadow: '0 4px 15px rgba(139, 29, 65, 0.2)'
          }}>
            <Pencil size={16} /> Edit Profile
          </Link>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="profile-grid" style={{ padding: '0 16px' }}>
        
        {/* Left Column: Basic Info */}
        <div className="royal-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--royal-text-dark)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={20} color="var(--royal-maroon)" /> Basic Information
          </h3>
          <hr style={{ border: 'none', borderTop: '1px solid var(--royal-border)', margin: 0 }} />
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Store Name</label>
              <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                <span style={{ flex: 1, fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 500 }}>{getShopName(profile) || '-'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Contact Person</label>
              <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                <User size={18} color="var(--royal-text-gray)" style={{ marginRight: '12px' }} />
                <span style={{ flex: 1, fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 500 }}>{getContactPersonName(profile) || '-'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Phone Number</label>
              <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                <Phone size={18} color="var(--royal-text-gray)" style={{ marginRight: '12px' }} />
                <span style={{ flex: 1, fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 500 }}>{profile?.phone || '-'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Email Address</label>
              <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                <Mail size={18} color="var(--royal-text-gray)" style={{ marginRight: '12px' }} />
                <span style={{ flex: 1, fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 500 }}>{profile?.email || '-'}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Business Details */}
        <div className="royal-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--royal-text-dark)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Briefcase size={20} color="var(--royal-maroon)" /> Business Details
          </h3>
          <hr style={{ border: 'none', borderTop: '1px solid var(--royal-border)', margin: 0 }} />
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Registered Address</label>
              <div style={{ display: 'flex', alignItems: 'flex-start', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                <MapPin size={18} color="var(--royal-text-gray)" style={{ marginRight: '12px', marginTop: '2px' }} />
                <span style={{ flex: 1, fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 500, lineHeight: 1.5 }}>
                  {profile?.address || '-'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>GSTIN</label>
                <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                  <Briefcase size={18} color="var(--royal-text-gray)" style={{ marginRight: '8px' }} />
                  <span style={{ flex: 1, fontSize: '14px', color: 'var(--royal-text-dark)', fontWeight: 500 }}>{profile?.gst_number || profile?.pan_gst || profile?.panGst || '-'}</span>
                </div>
              </div>
              <div style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>FSSAI License</label>
                <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                  <ShieldCheck size={18} color="var(--royal-text-gray)" style={{ marginRight: '8px' }} />
                  <span style={{ flex: 1, fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 500 }}>
                    {profile?.fssai_license_number || profile?.fssaiLicenseNumber || 'Not Provided'}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Operating Hours</label>
              <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                <Clock size={18} color="var(--royal-text-gray)" style={{ marginRight: '12px' }} />
                <span style={{ flex: 1, fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 500 }}>{profile?.operatingHours || '09:00 AM - 09:00 PM (Mon - Sat)'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Payout Bank Account</label>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', background: 'rgba(0,0,0,0.02)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--royal-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Landmark size={18} color="var(--royal-maroon)" />
                  <div>
                    <div style={{ fontSize: '15px', color: 'var(--royal-text-dark)', fontWeight: 600 }}>
                      {profile?.bank_account_number_masked
                        ? `${profile?.bank_account_name || profile?.business_name || 'Beneficiary'} • ${profile.bank_account_number_masked}`
                        : 'No payout bank account saved yet'}
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--royal-text-gray)' }}>
                      {profile?.bank_ifsc_code ? `IFSC: ${profile.bank_ifsc_code}` : 'Add IFSC & Account Number in Edit Profile to enable withdrawals'}
                      {typeof profile?.commission_rate === 'number' ? ` • Platform Commission: ${profile.commission_rate}%` : ''}
                    </div>
                  </div>
                </div>
                <Link href="/profile/edit" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--royal-maroon)', textDecoration: 'underline' }}>
                  {profile?.bank_account_number_masked ? 'Update Bank Details' : 'Link Bank Account'}
                </Link>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
