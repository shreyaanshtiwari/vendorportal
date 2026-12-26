"use client";

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, UserPlus, Trash2, Shield, Mail, CheckCircle2, AlertCircle
} from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { Skeleton } from '../../components/ui/Skeleton';

interface VendorMember {
  id: string;
  user_id?: string;
  vendor_id?: string;
  member_role?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  created_at?: string;
}

export default function TeamMembersPage() {
  const [members, setMembers] = useState<VendorMember[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>('STAFF');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'MANAGER' | 'STAFF' | 'OWNER'>('MANAGER');
  const [isAdding, setIsAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchApi('/vendor/members');
      if (data && Array.isArray(data.members)) {
        setMembers(data.members);
      } else if (Array.isArray(data)) {
        setMembers(data);
      } else {
        setMembers([]);
      }
      if (data?.current_user_role) {
        setCurrentUserRole(String(data.current_user_role).toUpperCase());
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load store team members.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsAdding(true);
    setError('');
    setSuccessMsg('');
    try {
      await fetchApi('/vendor/members', {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail.trim(),
          member_role: inviteRole,
        }),
      });
      setSuccessMsg(`Added ${inviteEmail.trim()} as ${inviteRole}.`);
      setInviteEmail('');
      await loadMembers();
    } catch (err: any) {
      setError(err.message || 'Unable to add member. Ensure they already have a SwadDesh account.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveMember = async (member: VendorMember) => {
    setRemovingId(member.id);
    setError('');
    setSuccessMsg('');
    try {
      await fetchApi(`/vendor/members/${member.id}`, { method: 'DELETE' });
      setSuccessMsg(`Removed ${member.full_name || member.email || 'team member'} from store.`);
      await loadMembers();
    } catch (err: any) {
      setError(err.message || 'Failed to remove team member.');
    } finally {
      setRemovingId(null);
    }
  };

  const isOwner = currentUserRole === 'OWNER';

  return (
    <div style={{ padding: '24px', maxWidth: '920px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: 700, color: 'var(--royal-text-dark)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={22} color="var(--royal-maroon)" /> Team &amp; Staff Access
          </h2>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--royal-text-gray)' }}>
            Manage who can handle orders, catalog items, and withdrawals for your store.
          </p>
        </div>
        <span style={{
          padding: '6px 12px',
          borderRadius: '20px',
          background: '#fef3c7',
          color: '#92400e',
          fontSize: '12px',
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}>
          <Shield size={14} /> Your Role: {currentUserRole}
        </span>
      </div>

      {error && (
        <div style={{ padding: '12px 14px', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={16} /> <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div style={{ padding: '12px 14px', borderRadius: '10px', background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={16} /> <span>{successMsg}</span>
        </div>
      )}

      {isOwner ? (
        <form onSubmit={handleAddMember} className="royal-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '15px', color: 'var(--royal-text-dark)' }}>
            <UserPlus size={18} color="var(--royal-maroon)" /> Add Team Member
          </div>
          <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--royal-text-gray)' }}>
            Enter the registered SwadDesh email address or User ID of the person you want to grant store access to.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px auto', gap: '10px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Mail size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--royal-text-gray)' }} />
              <input
                type="text"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="staff@example.com or user UUID"
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  borderRadius: '10px',
                  border: '1px solid var(--royal-border)',
                  fontSize: '13.5px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as 'MANAGER' | 'STAFF' | 'OWNER')}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid var(--royal-border)',
                fontSize: '13.5px',
                background: '#fff',
              }}
            >
              <option value="MANAGER">Manager (Orders + Catalog)</option>
              <option value="STAFF">Staff (Read + Pack Orders)</option>
              <option value="OWNER">Owner (Full Admin)</option>
            </select>
            <button
              type="submit"
              disabled={isAdding || !inviteEmail.trim()}
              className="btn-royal-maroon"
              style={{ padding: '10px 18px', borderRadius: '10px', fontWeight: 600, fontSize: '13.5px', cursor: isAdding ? 'not-allowed' : 'pointer' }}
            >
              {isAdding ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      ) : (
        <div className="royal-card" style={{ padding: '14px 18px', background: '#fffbeb', border: '1px solid #fde68a', fontSize: '13px', color: '#92400e' }}>
          Only Store Owners can invite or remove team members. You can view the current team roster below.
        </div>
      )}

      <div className="royal-card" style={{ padding: '20px' }}>
        <h3 style={{ margin: '0 0 14px', fontSize: '16px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
          Active Store Members ({members.length})
        </h3>
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--royal-border, #f3e8dd)',
                  background: '#fff',
                }}
              >
                <div style={{ flex: 1 }}>
                  <Skeleton width="160px" height="15px" style={{ marginBottom: '6px' }} />
                  <Skeleton width="210px" height="12px" />
                </div>
                <Skeleton width="76px" height="26px" borderRadius="16px" />
              </div>
            ))}
          </div>
        ) : members.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--royal-text-gray)', fontSize: '13.5px' }}>
            No team members found for this vendor store.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {members.map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--royal-border, #f3e8dd)',
                  background: '#fff',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--royal-text-dark)' }}>
                    {m.full_name || m.email || m.user_id || 'Store Member'}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--royal-text-gray)' }}>
                    {m.email || 'No email recorded'} {m.phone ? `• ${m.phone}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                  <span style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    background: m.member_role === 'OWNER' ? '#fef3c7' : m.member_role === 'MANAGER' ? '#e0f2fe' : '#f3f4f6',
                    color: m.member_role === 'OWNER' ? '#92400e' : m.member_role === 'MANAGER' ? '#075985' : '#374151',
                  }}>
                    {m.member_role || 'STAFF'}
                  </span>
                  {isOwner && (
                    <button
                      type="button"
                      disabled={removingId === m.id}
                      onClick={() => handleRemoveMember(m)}
                      title="Remove member"
                      style={{
                        border: '1px solid #fecaca',
                        background: '#fff',
                        color: '#dc2626',
                        borderRadius: '8px',
                        padding: '6px 10px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: removingId === m.id ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Trash2 size={13} /> {removingId === m.id ? '...' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
