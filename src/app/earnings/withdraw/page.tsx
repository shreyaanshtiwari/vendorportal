"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Landmark, ArrowRight, IndianRupee, ShieldCheck, CheckCircle2, AlertCircle, Clock
} from 'lucide-react';
import { fetchApi } from '../../../lib/api';
import { Skeleton } from '../../../components/ui/Skeleton';

interface PayoutRequestItem {
  event_id: string;
  amount: number;
  status: string;
  bank_masked?: string;
  ifsc?: string;
  notes?: string;
  utr?: string;
  created_at?: string;
}

export default function WithdrawEarningsPage() {
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [availableBalance, setAvailableBalance] = useState(0);
  const [bankSummary, setBankSummary] = useState<{
    accountName: string;
    maskedAccount: string;
    ifscCode: string;
  }>({ accountName: '', maskedAccount: '', ifscCode: '' });
  const [requests, setRequests] = useState<PayoutRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadWithdrawContext = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [earnings, profile, reqList] = await Promise.all([
        fetchApi('/vendor/earnings'),
        fetchApi('/vendor/profile'),
        fetchApi('/vendor/payouts/requests').catch(() => []),
      ]);
      setAvailableBalance(earnings?.available_balance || 0);
      setBankSummary({
        accountName: profile?.bank_account_name || profile?.business_name || '',
        maskedAccount: profile?.bank_account_number_masked || '',
        ifscCode: profile?.bank_ifsc_code || '',
      });
      setRequests(Array.isArray(reqList) ? reqList : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load withdrawal details.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWithdrawContext();
  }, [loadWithdrawContext]);

  const hasBankDetails = Boolean(bankSummary.maskedAccount && bankSummary.ifscCode);
  const hasActivePendingRequest = requests.some((r) => r.status === 'REQUESTED' || r.status === 'PROCESSING');

  const handleWithdraw = async () => {
    const amountNum = Number(withdrawAmount);
    if (!amountNum || amountNum < 500 || amountNum > availableBalance) return;
    setIsSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetchApi('/vendor/payouts/request', {
        method: 'POST',
        body: JSON.stringify({
          amount: amountNum,
          notes: notes.trim(),
        }),
      });
      setSuccessMsg(res?.message || 'Withdrawal request submitted to SwadDesh Finance Team.');
      setWithdrawAmount('');
      setNotes('');
      await loadWithdrawContext();
    } catch (err: any) {
      setError(err.message || 'Failed to submit withdrawal request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '24px', maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="royal-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <Skeleton width="180px" height="24px" />
            <Skeleton width="280px" height="14px" />
          </div>
          <Skeleton width="100%" height="84px" borderRadius="12px" />
          <Skeleton width="100%" height="48px" borderRadius="10px" />
          <Skeleton width="100%" height="48px" borderRadius="10px" />
          <Skeleton width="100%" height="46px" borderRadius="10px" />
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="royal-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
            Withdraw Earnings
          </h3>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--royal-text-gray)' }}>
            Transfer available store balance to your verified payout bank account.
          </p>
        </div>

        {error && (
          <div style={{ padding: '12px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '10px', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <AlertCircle size={16} /> <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div style={{ padding: '12px', background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', borderRadius: '10px', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <CheckCircle2 size={16} /> <span>{successMsg}</span>
          </div>
        )}

        <div style={{
          background: '#fef3c7',
          borderRadius: '12px',
          padding: '16px 20px',
          border: '1px solid #fde68a',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '14px', fontWeight: 600, color: '#92400e' }}>Available Balance</span>
          <span style={{ fontSize: '20px', fontWeight: 800, color: '#92400e' }}>
            ₹{availableBalance.toLocaleString('en-IN')}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
            Withdraw to
          </h4>
          {hasBankDetails ? (
            <Link href="/profile/edit" style={{ textDecoration: 'none' }}>
              <div style={{
                border: '1px solid #d1fae5',
                background: '#f0fdf4',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: '50%',
                    background: '#d1fae5', color: '#059669',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Landmark size={20} />
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>
                      {bankSummary.accountName || 'Verified Bank Account'} ({bankSummary.maskedAccount})
                    </h4>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--royal-text-gray)' }}>
                      IFSC: {bankSummary.ifscCode} • Click to update bank details
                    </p>
                  </div>
                </div>
                <ArrowRight size={20} color="var(--royal-text-gray)" />
              </div>
            </Link>
          ) : (
            <Link href="/profile/edit" style={{ textDecoration: 'none' }}>
              <div style={{
                border: '1px dashed var(--royal-maroon)',
                background: '#fff8f6',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: '50%',
                    background: '#fce8e6', color: 'var(--royal-maroon)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Landmark size={20} />
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>
                      Add Bank Account
                    </h4>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--royal-text-gray)' }}>
                      Save Account Holder Name, Account Number &amp; IFSC in Store Profile
                    </p>
                  </div>
                </div>
                <ArrowRight size={20} color="var(--royal-maroon)" />
              </div>
            </Link>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '14px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
            Withdrawal Amount
          </label>
          <div style={{ position: 'relative' }}>
            <IndianRupee size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--royal-text-gray)' }} />
            <input
              type="number"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="Enter amount (min ₹500)"
              max={availableBalance}
              style={{
                width: '100%',
                padding: '12px 14px 12px 40px',
                borderRadius: '10px',
                border: '1px solid var(--royal-border)',
                fontSize: '15px',
                fontWeight: 600,
                boxSizing: 'border-box',
                outline: 'none'
              }}
            />
          </div>
          <span style={{ fontSize: '12.5px', color: 'var(--royal-text-gray)' }}>
            Minimum withdrawal amount: ₹500 • Max: ₹{availableBalance.toLocaleString('en-IN')}
          </span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note for Finance Team (e.g. Urgent weekly settlement)"
            style={{
              width: '100%',
              marginTop: '6px',
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid var(--royal-border)',
              fontSize: '13.5px',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
          <ShieldCheck size={18} color="#059669" />
          <span style={{ fontSize: '12.5px', color: 'var(--royal-text-gray)' }}>
            SwadDesh Finance verifies delivered orders and settles approved batches via NEFT/IMPS with UTR tracking.
          </span>
        </div>

        <div style={{ marginTop: '4px' }}>
          <button
            type="button"
            onClick={handleWithdraw}
            disabled={
              isSubmitting
              || !hasBankDetails
              || hasActivePendingRequest
              || !withdrawAmount
              || Number(withdrawAmount) < 500
              || Number(withdrawAmount) > availableBalance
            }
            className="btn-royal-maroon"
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: (!hasBankDetails || hasActivePendingRequest || !withdrawAmount || Number(withdrawAmount) < 500 || Number(withdrawAmount) > availableBalance || isSubmitting) ? 'not-allowed' : 'pointer',
              opacity: (!hasBankDetails || hasActivePendingRequest || !withdrawAmount || Number(withdrawAmount) < 500 || Number(withdrawAmount) > availableBalance || isSubmitting) ? 0.5 : 1,
            }}
          >
            {isSubmitting
              ? 'Submitting Request...'
              : hasActivePendingRequest
              ? 'Withdrawal Request Already In Review'
              : !hasBankDetails
              ? 'Save Bank Account to Withdraw'
              : 'Withdraw Now'}
          </button>
        </div>
      </div>

      {requests.length > 0 && (
        <div className="royal-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--royal-text-dark)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={16} color="var(--royal-maroon)" /> Recent Withdrawal Requests
          </h4>
          {requests.map((req) => (
            <div
              key={req.event_id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid var(--royal-border, #e5e7eb)',
                background: '#fff',
                gap: '12px'
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--royal-text-dark)' }}>
                  ₹{Number(req.amount || 0).toLocaleString('en-IN')}
                  {req.bank_masked ? ` -> ${req.bank_masked}` : ''}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--royal-text-gray)' }}>
                  {req.created_at ? req.created_at.slice(0, 10) : 'Recently'}
                  {req.utr ? ` • UTR: ${req.utr}` : req.notes ? ` • ${req.notes}` : ''}
                </div>
              </div>
              <span style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: 700,
                background: req.status === 'SETTLED' ? '#dcfce7' : req.status === 'REJECTED' ? '#fee2e2' : '#fef3c7',
                color: req.status === 'SETTLED' ? '#15803d' : req.status === 'REJECTED' ? '#b91c1c' : '#92400e',
              }}>
                {req.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
