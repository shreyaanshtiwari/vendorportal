"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, CheckCircle } from 'lucide-react';
import { fetchApi } from '../../../lib/api';
import { loadStoredVendorProfile } from '../../../lib/profile';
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

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

const INDIAN_UNION_TERRITORIES = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

const ALL_INDIAN_STATES_AND_UTS = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES];
const ALL_STATES_LOOKUP = new Map(
  ALL_INDIAN_STATES_AND_UTS.map((state) => [state.toLowerCase(), state]),
);

function getRegionLabel(r: RegionOption): string {
  return String(r.state_name || r.region_title || r.name || '').trim();
}

function findMatchingDbRegion(label: string, dbRegions: RegionOption[]): RegionOption | undefined {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return undefined;
  return dbRegions.find((r) =>
    [r.state_name, r.region_title, r.name]
      .filter(Boolean)
      .some((candidate) => String(candidate).trim().toLowerCase() === normalized),
  );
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
    stock: '',
  });

  useEffect(() => {
    let active = true;
    const loadTaxonomies = async () => {
      try {
        const [catsDb, regsDb] = await Promise.allSettled([
          supabase
            .from('categories')
            .select('id, name, slug')
            .eq('is_active', true)
            .order('display_order', { ascending: true }),
          supabase
            .from('regions')
            .select('id, state_name, region_title')
            .eq('is_active', true)
            .order('display_order', { ascending: true }),
        ]);

        let cats: CategoryOption[] =
          catsDb.status === 'fulfilled' && Array.isArray(catsDb.value.data) ? catsDb.value.data : [];
        let regs: RegionOption[] =
          regsDb.status === 'fulfilled' && Array.isArray(regsDb.value.data) ? regsDb.value.data : [];

        if (cats.length === 0) {
          const catsApi = await fetchApi('/categories').catch(() => []);
          if (Array.isArray(catsApi)) cats = catsApi;
        }
        if (regs.length === 0) {
          const regsApi = await fetchApi('/regions').catch(() => []);
          if (Array.isArray(regsApi)) regs = regsApi;
        }

        if (!active) return;

        const storedProfile = loadStoredVendorProfile();
        const storedStateRaw = String(storedProfile?.pickup_state || storedProfile?.state || '').trim();
        const canonicalStoredState = ALL_STATES_LOOKUP.get(storedStateRaw.toLowerCase()) || '';
        const matchingCustomRegion = canonicalStoredState
          ? undefined
          : findMatchingDbRegion(storedStateRaw, regs);
        const defaultRegion = canonicalStoredState || matchingCustomRegion?.id || '';

        setCategories(cats);
        setRegions(regs);
        setForm((prev) => ({
          ...prev,
          category_id: prev.category_id || cats[0]?.id || '',
          region: prev.region || defaultRegion,
        }));
      } catch {
        // Fallback options remain populated via ALL_INDIAN_STATES_AND_UTS
      } finally {
        if (active) setLoadingTaxonomies(false);
      }
    };
    loadTaxonomies();
    return () => { active = false; };
  }, []);

  const customDbRegions = React.useMemo(() => {
    const seen = new Set<string>();
    return regions.filter((r) => {
      const label = getRegionLabel(r);
      const lower = label.toLowerCase();
      if (!label || !r.id || ALL_STATES_LOOKUP.has(lower) || seen.has(lower)) return false;
      seen.add(lower);
      return true;
    });
  }, [regions]);

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError('Product name is required');
      return;
    }
    if (!form.region.trim()) {
      setError('Origin region / state is required');
      return;
    }
    const costPrice = parseFloat(form.vendor_price);
    if (!Number.isFinite(costPrice) || costPrice <= 0) {
      setError('Please enter a valid cost price greater than ₹0');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const cleanName = form.name.trim();
      const regionInput = form.region.trim();
      const matchedDb = findMatchingDbRegion(regionInput, regions);
      const resolvedRegionValue = matchedDb?.id || regionInput;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolvedRegionValue);

      // Authoritative backend product creation enforces Manager/Owner role and vendor status
      const parsedStock = form.stock.trim() !== '' ? Math.max(0, Math.floor(Number(form.stock))) : 0;
      await fetchApi('/vendor/products', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanName,
          ...(form.category_id ? { category_id: form.category_id } : {}),
          ...(isUuid ? { region_id: resolvedRegionValue } : { region: regionInput }),
          vendor_price: costPrice,
          stock: Number.isFinite(parsedStock) ? parsedStock : 0,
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
            <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>Origin Region / State *</label>
            <select
              value={form.region}
              onChange={(e) => handleChange('region', e.target.value)}
              style={inputStyle}
            >
              <option value="">-- Select State / Region --</option>
              {customDbRegions.length > 0 && (
                <optgroup label="Configured Regions">
                  {customDbRegions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {getRegionLabel(r)}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Indian States">
                {INDIAN_STATES.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Union Territories">
                {INDIAN_UNION_TERRITORIES.map((utName) => (
                  <option key={utName} value={utName}>
                    {utName}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <div style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>Your Cost Price (₹) *</label>
            <input 
              type="number" 
              min="1"
              step="0.01"
              placeholder="e.g. 300" 
              value={form.vendor_price}
              onChange={(e) => handleChange('vendor_price', e.target.value)}
              style={inputStyle}
            />
            <span style={{ fontSize: '12px', color: 'var(--royal-text-gray)' }}>
              Your exact payout price. Customer selling price is reviewed by admin.
            </span>
          </div>
          <div style={{ flex: '1 1 160px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--royal-text-dark)' }}>Initial Stock (Units)</label>
            <input 
              type="number" 
              min="0"
              step="1"
              placeholder="e.g. 25" 
              value={form.stock}
              onChange={(e) => handleChange('stock', e.target.value)}
              style={inputStyle}
            />
            <span style={{ fontSize: '12px', color: 'var(--royal-text-gray)' }}>
              Optional starting units (can be updated anytime in Inventory).
            </span>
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
