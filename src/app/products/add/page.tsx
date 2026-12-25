"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, CheckCircle } from 'lucide-react';
import { fetchApi } from '../../../lib/api';
import { supabase } from '../../../lib/supabase';
import '../../../styles/dashboard.css';

interface CategoryOption {
  id: string;
  name: string;
  slug?: string;
}

interface RegionOption {
  id: string;
  name?: string;
  state_name?: string;
  region_title?: string;
}

export default function AddProductPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [regions, setRegions] = useState<RegionOption[]>([]);
  const [loadingTaxonomies, setLoadingTaxonomies] = useState(true);
  
  const [form, setForm] = useState({
    name: '',
    category_id: '',
    region: '',
    vendor_price: '',
  });

  useEffect(() => {
    let active = true;
    const loadTaxonomies = async () => {
      try {
        const [catsApi, regsApi] = await Promise.allSettled([
          fetchApi('/categories'),
          fetchApi('/regions'),
        ]);
        let cats: CategoryOption[] =
          catsApi.status === 'fulfilled' && Array.isArray(catsApi.value) ? catsApi.value : [];
        let regs: RegionOption[] =
          regsApi.status === 'fulfilled' && Array.isArray(regsApi.value) ? regsApi.value : [];

        if (cats.length === 0) {
          const { data } = await supabase
            .from('categories')
            .select('id, name, slug')
            .eq('is_active', true)
            .order('display_order', { ascending: true });
          if (Array.isArray(data)) cats = data;
        }
        if (regs.length === 0) {
          const { data } = await supabase
            .from('regions')
            .select('id, state_name, region_title')
            .eq('is_active', true)
            .order('display_order', { ascending: true });
          if (Array.isArray(data)) regs = data;
        }

        if (!active) return;
        setCategories(cats);
        setRegions(regs);
        setForm((prev) => ({
          ...prev,
          category_id: prev.category_id || cats[0]?.id || '',
          region:
            prev.region ||
            regs[0]?.id ||
            regs[0]?.state_name ||
            regs[0]?.name ||
            '',
        }));
      } catch {
        // Non-blocking: user can still enter fallback region text
      } finally {
        if (active) setLoadingTaxonomies(false);
      }
    };
    loadTaxonomies();
    return () => { active = false; };
  }, []);

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError('Product name is required');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const costPrice = parseFloat(form.vendor_price) || 0;
      const cleanName = form.name.trim();
      const regionInput = form.region?.trim() || 'India';
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(regionInput);

      // Authoritative backend product creation enforces Manager/Owner role and vendor status
      await fetchApi('/vendor/products', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanName,
          ...(form.category_id ? { category_id: form.category_id } : {}),
          ...(isUuid ? { region_id: regionInput } : { region: regionInput }),
          vendor_price: costPrice,
          stock: 0,
        }),
      });

      setSuccess('Product listed successfully! It is now pending admin approval.');
      setTimeout(() => router.push('/products'), 2000);
    } catch (err: any) {
      let msg = err.message || 'Failed to add product';
      msg = msg.replace(/^API request failed \[[^\]]+\]:\s*/, '');
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1px solid var(--royal-border)',
    outline: 'none',
    fontSize: '14px',
    color: 'var(--royal-text-dark)',
    background: 'white',
    boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
    width: '100%',
  };

  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto', paddingBottom: '80px' }}>
      
      {/* Page Title */}
      <div className="desktop-only" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--royal-text-dark)', margin: 0 }}>Add New Product Listing</h1>
        <p style={{ fontSize: '14px', color: 'var(--royal-text-gray)', margin: '4px 0 0' }}>Enter details to list a new item on the website. Stock quantities can be managed separately in Inventory.</p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div style={{ padding: '16px', background: '#dcfce7', color: '#166534', borderRadius: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
          <CheckCircle size={20} /> {success}
        </div>
      )}
      {error && (
        <div style={{ padding: '16px', background: '#fee2e2', color: '#b91c1c', borderRadius: '12px', marginBottom: '16px', fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Product Name */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>Product Name *</label>
          <input 
            type="text" 
            placeholder="Enter product name" 
            value={form.name}
            onChange={(e) => handleChange('name', e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* Category, Region & Vendor Price Row */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>Category</label>
            <select
              value={form.category_id}
              onChange={(e) => handleChange('category_id', e.target.value)}
              disabled={loadingTaxonomies && categories.length === 0}
              style={inputStyle}
            >
              {categories.length === 0 ? (
                <option value="">{loadingTaxonomies ? 'Loading categories...' : 'Regional Delicacies (Default)'}</option>
              ) : (
                categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </div>
          <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>Origin Region / State</label>
            {regions.length > 0 ? (
              <select
                value={form.region}
                onChange={(e) => handleChange('region', e.target.value)}
                style={inputStyle}
              >
                {regions.map((r) => {
                  const label = r.state_name || r.region_title || r.name || 'Region';
                  return (
                    <option key={r.id} value={r.id}>
                      {label}
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                type="text"
                placeholder="e.g. Rajasthan, Bihar"
                value={form.region}
                onChange={(e) => handleChange('region', e.target.value)}
                style={inputStyle}
              />
            )}
          </div>
          <div style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>Your Cost Price (₹)</label>
            <input 
              type="number" 
              placeholder="e.g. 400" 
              value={form.vendor_price}
              onChange={(e) => handleChange('vendor_price', e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        {/* Save Button */}
        <div style={{ marginTop: '8px' }}>
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ 
              width: '100%', 
              padding: '16px', 
              background: isSubmitting ? '#999' : 'var(--royal-maroon)', 
              color: 'white', 
              border: 'none', 
              borderRadius: '12px', 
              fontSize: '15px', 
              fontWeight: 600,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(74, 4, 4, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                Submitting...
              </>
            ) : (
              'Save Product'
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
