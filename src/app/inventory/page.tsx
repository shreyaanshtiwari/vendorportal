"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  Boxes, 
  Search, 
  Plus, 
  Minus,
  Loader2, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  RefreshCw, 
  X, 
  ShieldCheck,
  Package,
  Save
} from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import '../../styles/dashboard.css';
import { Skeleton } from '../../components/ui/Skeleton';

interface InventoryItem {
  id: string; // product id
  variant_id?: string;
  name: string;
  category?: string;
  region?: string;
  price: number;
  stock: number;
  approval_status: string;
  is_active: boolean;
  image?: string;
  image_url?: string;
  sku?: string;
  variant_name?: string;
}

function InventoryContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams?.get('search') || '';

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [filterTab, setFilterTab] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [draftStocks, setDraftStocks] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Quick Restock / Adjust Modal
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustMode, setAdjustMode] = useState<'ADD' | 'SET'>('ADD');
  const [adjustAmount, setAdjustAmount] = useState('20');
  const [adjustReason, setAdjustReason] = useState('Fresh batch prepared');
  const [adjustSaving, setAdjustSaving] = useState(false);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadInventory = async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError('');

    try {
      let list: InventoryItem[] = [];
      const vendorId = typeof window !== 'undefined' ? localStorage.getItem('swaddesh_vendor_id') : null;

      // 1. Direct Supabase query (Authoritative for product variants and real stock)
      if (vendorId) {
        const { data: prods, error: supaErr } = await supabase
          .from('products')
          .select('id, name, is_active, approval_status, category_id, region:regions(state_name, region_title), variants:product_variants(*), images:product_images(image_url,is_primary)')
          .eq('vendor_id', vendorId)
          .order('created_at', { ascending: false });

        if (!supaErr && prods) {
          list = prods.map((p: any) => {
            const v = p.variants?.find((vr: any) => vr.is_default) || p.variants?.[0] || {};
            const stockQty = Number(v.stock_quantity ?? 0);
            const primaryImg = (p.images || []).find((im: any) => im.is_primary)?.image_url || p.images?.[0]?.image_url || '/placeholder-sweet.png';
            return {
              id: p.id,
              variant_id: v.id,
              name: p.name,
              category: p.category_id,
              region: p.region?.state_name || p.region?.region_title || 'India',
              price: v.vendor_price || v.selling_price || 0,
              stock: isNaN(stockQty) ? 0 : stockQty,
              approval_status: p.approval_status || 'PENDING',
              is_active: p.is_active ?? true,
              image: primaryImg,
              image_url: primaryImg,
              sku: v.sku || `${p.name.toLowerCase().slice(0, 4)}-std`,
              variant_name: v.variant_name || 'Standard Pack',
            };
          });
        }
      }

      // 2. Fallback to backend API if Supabase list empty
      if (list.length === 0) {
        try {
          const apiData = await fetchApi('/vendor/catalog/products').catch(() => fetchApi('/vendor/products'));
          const rawItems = Array.isArray(apiData) ? apiData : (apiData?.products || []);
          if (rawItems.length > 0) {
            list = rawItems.map((p: any) => {
              const v = (Array.isArray(p.variants) && (p.variants.find((vr: any) => vr.is_default) || p.variants[0])) || {};
              return {
                id: p.id,
                variant_id: v.id,
                name: p.name,
                category: p.category,
                region: p.region || 'India',
                price: v.vendor_price || p.vendor_price || v.selling_price || p.price || 0,
                stock: Number(v.stock_quantity ?? p.stock_quantity ?? p.stock ?? 0),
                approval_status: p.approval_status || 'PENDING',
                is_active: p.is_active ?? true,
                image: p.image || p.image_url || '/placeholder-sweet.png',
                image_url: p.image || p.image_url || '/placeholder-sweet.png',
                sku: v.sku || p.sku || 'SKU-STD',
                variant_name: v.variant_name || p.variant_name || 'Standard Pack',
              };
            });
          }
        } catch (apiErr) {
          console.warn('Backend catalog API call failed:', apiErr);
        }
      }

      setItems(list);
      const initialDrafts: Record<string, number> = {};
      list.forEach((it) => {
        initialDrafts[it.id] = it.stock;
      });
      setDraftStocks(initialDrafts);
    } catch (err: any) {
      console.error('Failed to load inventory:', err);
      setError(err.message || 'Failed to load inventory items.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const persistVariantStock = async (item: InventoryItem, nextStock: number, reasonText: string) => {
    const cleanStock = Math.max(0, Math.floor(Number(nextStock)));
    if (!Number.isFinite(cleanStock)) {
      throw new Error('Please enter a valid non-negative stock quantity.');
    }

    let targetVariantId = item.variant_id;
    if (!targetVariantId) {
      const { data: vRows } = await supabase
        .from('product_variants')
        .select('id')
        .eq('product_id', item.id)
        .order('is_default', { ascending: false })
        .limit(1);
      targetVariantId = vRows?.[0]?.id;
    }

    if (!targetVariantId) {
      throw new Error('No product variant found for this item. Please refresh and try again.');
    }

    await fetchApi(`/vendor/catalog/variants/${targetVariantId}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({
        stock_quantity: cleanStock,
        reason: reasonText.trim() || 'Vendor inventory stock update',
      }),
    });

    setItems((prev) =>
      prev.map((it) =>
        it.id === item.id ? { ...it, variant_id: targetVariantId, stock: cleanStock } : it,
      ),
    );
    setDraftStocks((prev) => ({ ...prev, [item.id]: cleanStock }));
  };

  const handleSaveInlineStock = async (item: InventoryItem) => {
    const nextQty = draftStocks[item.id] ?? item.stock;
    setSavingId(item.id);
    try {
      await persistVariantStock(item, nextQty, 'Manual stock adjustment from Vendor Portal');
      showToast(`Stock for "${item.name}" updated to ${Math.max(0, Math.floor(nextQty))} units.`);
    } catch (err: any) {
      setDraftStocks((prev) => ({ ...prev, [item.id]: item.stock }));
      showToast(err?.message || 'Failed to update stock quantity.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const openAdjustModal = (item: InventoryItem) => {
    setAdjustItem(item);
    setAdjustMode('ADD');
    setAdjustAmount('20');
    setAdjustReason('Fresh batch prepared');
  };

  const handleConfirmModalAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;
    const parsed = Math.floor(Number(adjustAmount));
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToast('Please enter a valid quantity (0 or greater).', 'error');
      return;
    }
    const targetQty = adjustMode === 'ADD' ? adjustItem.stock + parsed : parsed;
    setAdjustSaving(true);
    try {
      await persistVariantStock(
        adjustItem,
        targetQty,
        adjustReason || (adjustMode === 'ADD' ? `Restocked +${parsed} units` : `Set stock to ${targetQty} units`),
      );
      showToast(`Stock for "${adjustItem.name}" updated to ${targetQty} units.`);
      setAdjustItem(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update stock quantity.', 'error');
    } finally {
      setAdjustSaving(false);
    }
  };

  // Summary Metrics
  const metrics = useMemo(() => {
    const totalProducts = items.length;
    const totalUnits = items.reduce((acc, curr) => acc + (curr.stock || 0), 0);
    const lowStockCount = items.filter(i => i.stock > 0 && i.stock <= 10).length;
    const outOfStockCount = items.filter(i => i.stock === 0).length;
    const inStockCount = items.filter(i => i.stock > 10).length;

    return { totalProducts, totalUnits, lowStockCount, outOfStockCount, inStockCount };
  }, [items]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.sku && item.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.region && item.region.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;

      if (filterTab === 'in_stock') return item.stock > 10;
      if (filterTab === 'low_stock') return item.stock > 0 && item.stock <= 10;
      if (filterTab === 'out_of_stock') return item.stock === 0;

      return true;
    });
  }, [items, searchQuery, filterTab]);

  return (
    <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', paddingBottom: '60px', position: 'relative' }}>
      
      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '12px 18px',
          borderRadius: '12px',
          background: toastMsg.type === 'success' ? '#065f46' : '#991b1b',
          color: 'white',
          boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          fontSize: '13.5px',
          fontWeight: 600,
        }}>
          {toastMsg.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Header & Page Title */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '18px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--royal-text-dark)', margin: 0 }}>
              Inventory & Stock Management
            </h1>
            <span style={{ 
              fontSize: '11px', 
              fontWeight: 700, 
              background: '#ecfdf5', 
              color: '#059669', 
              padding: '3px 8px', 
              borderRadius: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Live Sync
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--royal-text-gray)', margin: '4px 0 0' }}>
            Update and monitor available stock quantities across all your listed products.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button 
            onClick={() => loadInventory(true)}
            disabled={isRefreshing}
            style={{ 
              padding: '10px 14px', 
              background: 'white', 
              border: '1px solid var(--royal-border)', 
              borderRadius: '10px', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px',
              color: 'var(--royal-text-dark)'
            }}
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            Refresh
          </button>

          <Link href="/products" style={{ 
            padding: '10px 16px', 
            background: 'white', 
            border: '1.5px solid var(--royal-maroon)', 
            borderRadius: '10px', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px',
            color: 'var(--royal-maroon)',
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: '13px'
          }}>
            <Package size={15} /> View Catalog
          </Link>

          <Link href="/products/add" style={{ 
            padding: '10px 16px', 
            background: 'var(--royal-maroon)', 
            borderRadius: '10px', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px',
            color: 'white',
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: '13px',
            boxShadow: '0 4px 12px rgba(139, 29, 65, 0.2)'
          }}>
            <Plus size={16} /> List Product
          </Link>
        </div>
      </div>

      {/* Live Stock Control Info Banner */}
      <div style={{
        padding: '12px 16px',
        background: '#f0fdf4',
        border: '1px solid #bbf7d0',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '20px',
        fontSize: '13px',
        color: '#166534'
      }}>
        <ShieldCheck size={20} color="#16a34a" style={{ flexShrink: 0 }} />
        <div>
          <strong>Vendor Inventory Control Enabled:</strong> Use the steppers or <strong>Restock</strong> button on any product below to update available units. Changes are logged cleanly and synced live across SwadDesh.
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', 
        gap: '14px', 
        marginBottom: '24px' 
      }}>
        {/* Total Units */}
        <div className="royal-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ 
            width: '46px', 
            height: '46px', 
            borderRadius: '12px', 
            background: 'rgba(99, 102, 241, 0.12)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: '#4f46e5'
          }}>
            <Boxes size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Total Stock Units</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--royal-text-dark)' }}>
              {isLoading ? <Skeleton width="48px" height="24px" style={{ marginTop: '4px' }} /> : metrics.totalUnits}
            </div>
          </div>
        </div>

        {/* In Stock */}
        <div className="royal-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ 
            width: '46px', 
            height: '46px', 
            borderRadius: '12px', 
            background: 'rgba(16, 185, 129, 0.12)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: '#059669'
          }}>
            <CheckCircle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Healthy Stock (&gt;10)</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#059669' }}>
              {isLoading ? <Skeleton width="48px" height="24px" style={{ marginTop: '4px' }} /> : metrics.inStockCount}
            </div>
          </div>
        </div>

        {/* Low Stock Warning */}
        <div className="royal-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ 
            width: '46px', 
            height: '46px', 
            borderRadius: '12px', 
            background: 'rgba(245, 158, 11, 0.12)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: '#d97706'
          }}>
            <AlertTriangle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Low Stock (≤ 10)</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#d97706' }}>
              {isLoading ? <Skeleton width="48px" height="24px" style={{ marginTop: '4px' }} /> : metrics.lowStockCount}
            </div>
          </div>
        </div>

        {/* Out of Stock Alert */}
        <div className="royal-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ 
            width: '46px', 
            height: '46px', 
            borderRadius: '12px', 
            background: 'rgba(239, 68, 68, 0.12)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: '#dc2626'
          }}>
            <XCircle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--royal-text-gray)' }}>Out of Stock (0)</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#dc2626' }}>
              {isLoading ? <Skeleton width="48px" height="24px" style={{ marginTop: '4px' }} /> : metrics.outOfStockCount}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '12px', 
        marginBottom: '20px' 
      }}>
        {/* Search */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={18} color="var(--royal-text-gray)" style={{ position: 'absolute', left: '14px', top: '12px' }} />
            <input 
              type="text" 
              placeholder="Search product name or SKU..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ 
                width: '100%', 
                padding: '12px 16px 12px 42px', 
                borderRadius: '12px', 
                border: '1px solid var(--royal-border)', 
                outline: 'none', 
                background: 'white', 
                fontSize: '14px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
              }}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: '12px', top: '12px', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {[
            { id: 'all', label: `All Products (${metrics.totalProducts})` },
            { id: 'in_stock', label: `In Stock (${metrics.inStockCount})` },
            { id: 'low_stock', label: `Low Stock (${metrics.lowStockCount})` },
            { id: 'out_of_stock', label: `Out of Stock (${metrics.outOfStockCount})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id as any)}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: 'none',
                background: filterTab === tab.id ? 'var(--royal-maroon)' : 'white',
                color: filterTab === tab.id ? 'white' : 'var(--royal-text-gray)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Skeletons */}
      {isLoading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="royal-card" style={{ padding: '18px', display: 'flex', gap: '16px', alignItems: 'center' }}>
              <Skeleton width="70px" height="70px" borderRadius="12px" />
              <div style={{ flex: 1 }}>
                <Skeleton width="45%" height="18px" style={{ marginBottom: '8px' }} />
                <Skeleton width="25%" height="12px" />
              </div>
              <Skeleton width="140px" height="38px" borderRadius="10px" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {error && !isLoading && (
        <div style={{ padding: '16px', background: '#fee2e2', color: '#b91c1c', borderRadius: '12px', fontWeight: 600 }}>
          {error}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredItems.length === 0 && (
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px', 
          background: 'white', 
          borderRadius: '16px', 
          border: '1px solid var(--royal-border)' 
        }}>
          <div style={{ fontSize: '36px', marginBottom: '10px' }}>📦</div>
          <h3 style={{ margin: '0 0 6px', color: 'var(--royal-text-dark)', fontWeight: 600 }}>
            {searchQuery ? 'No matching products found' : 'No inventory items listed'}
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: '13px', color: 'var(--royal-text-gray)' }}>
            {searchQuery ? 'Try clearing your search query.' : 'Add your first product in My Products to start managing stock levels.'}
          </p>
          {!searchQuery && (
            <Link href="/products/add" style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--royal-maroon)',
              color: 'white',
              padding: '10px 18px',
              borderRadius: '10px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '13px'
            }}>
              <Plus size={16} /> List First Product
            </Link>
          )}
        </div>
      )}

      {/* Inventory Items List (Interactive Stock Management) */}
      {!isLoading && !error && filteredItems.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {filteredItems.map(item => {
            const isOutOfStock = item.stock === 0;
            const isLowStock = item.stock > 0 && item.stock <= 10;
            const statusBg = isOutOfStock ? '#fee2e2' : isLowStock ? '#fef3c7' : '#dcfce7';
            const statusColor = isOutOfStock ? '#dc2626' : isLowStock ? '#d97706' : '#16a34a';
            const statusLabel = isOutOfStock ? 'Out of Stock (0)' : isLowStock ? `Low Stock (${item.stock})` : 'In Stock';
            const draftQty = draftStocks[item.id] ?? item.stock;
            const isDirty = draftQty !== item.stock;
            const isSaving = savingId === item.id;

            return (
              <div 
                key={item.id} 
                className="royal-card" 
                style={{ 
                  padding: '18px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                  position: 'relative'
                }}
              >
                {/* Product info (Left) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 280px' }}>
                  <div style={{ 
                    width: '70px', 
                    height: '70px', 
                    borderRadius: '12px', 
                    overflow: 'hidden', 
                    background: 'var(--royal-cream)',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px'
                  }}>
                    {item.image || item.image_url ? (
                      <img 
                        src={item.image || item.image_url} 
                        alt={item.name} 
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                      />
                    ) : '🥘'}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
                        {item.name}
                      </h4>
                      <span style={{ 
                        fontSize: '11px', 
                        fontWeight: 700, 
                        background: statusBg, 
                        color: statusColor, 
                        padding: '2px 8px', 
                        borderRadius: '6px' 
                      }}>
                        {statusLabel}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', fontSize: '12px', color: 'var(--royal-text-gray)', flexWrap: 'wrap' }}>
                      <span>SKU: {item.sku || 'STD'}</span>
                      <span>•</span>
                      <span>Your Cost: ₹{item.price}</span>
                      <span>•</span>
                      <span style={{ color: item.is_active ? '#059669' : '#94a3b8', fontWeight: 600 }}>
                        {item.is_active ? 'Catalog Active' : 'Catalog Paused'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stock Controls (Right) */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '10px', 
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end'
                }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    border: '1.5px solid var(--royal-border)',
                    borderRadius: '10px',
                    background: 'white',
                    overflow: 'hidden',
                    height: '38px'
                  }}>
                    <button
                      type="button"
                      onClick={() => setDraftStocks((prev) => ({ ...prev, [item.id]: Math.max(0, (prev[item.id] ?? item.stock) - 1) }))}
                      disabled={isSaving || draftQty <= 0}
                      title="Decrease by 1"
                      style={{
                        width: '34px',
                        height: '100%',
                        border: 'none',
                        background: '#faf6f0',
                        color: 'var(--royal-text-dark)',
                        cursor: isSaving || draftQty <= 0 ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: draftQty <= 0 ? 0.4 : 1,
                      }}
                    >
                      <Minus size={14} />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={draftQty}
                      disabled={isSaving}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const val = raw === '' ? 0 : Math.max(0, Math.floor(Number(raw) || 0));
                        setDraftStocks((prev) => ({ ...prev, [item.id]: val }));
                      }}
                      style={{
                        width: '62px',
                        height: '100%',
                        border: 'none',
                        borderLeft: '1px solid var(--royal-border)',
                        borderRight: '1px solid var(--royal-border)',
                        textAlign: 'center',
                        fontSize: '14px',
                        fontWeight: 700,
                        color: 'var(--royal-text-dark)',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setDraftStocks((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? item.stock) + 1 }))}
                      disabled={isSaving}
                      title="Increase by 1"
                      style={{
                        width: '34px',
                        height: '100%',
                        border: 'none',
                        background: '#faf6f0',
                        color: 'var(--royal-text-dark)',
                        cursor: isSaving ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveInlineStock(item)}
                    disabled={isSaving || !isDirty}
                    style={{
                      height: '38px',
                      padding: '0 14px',
                      borderRadius: '10px',
                      border: 'none',
                      background: isDirty ? 'var(--royal-maroon)' : '#e2e8f0',
                      color: isDirty ? 'white' : '#64748b',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: isSaving || !isDirty ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openAdjustModal(item)}
                    disabled={isSaving}
                    style={{
                      height: '38px',
                      padding: '0 14px',
                      borderRadius: '10px',
                      border: '1.5px solid var(--royal-maroon)',
                      background: 'white',
                      color: 'var(--royal-maroon)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: isSaving ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Plus size={14} /> Restock
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Batch Restock / Adjust Stock Modal */}
      {adjustItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.45)',
            backdropFilter: 'blur(3px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => !adjustSaving && setAdjustItem(null)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              maxWidth: '420px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.16)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--royal-text-dark)' }}>
                  Update Stock Level
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--royal-text-gray)' }}>
                  {adjustItem.name} (Current: <strong>{adjustItem.stock} units</strong>)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                disabled={adjustSaving}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmModalAdjust} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setAdjustMode('ADD')}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: adjustMode === 'ADD' ? '1.5px solid var(--royal-maroon)' : '1px solid #cbd5e1',
                    background: adjustMode === 'ADD' ? '#fdf2f2' : 'white',
                    color: adjustMode === 'ADD' ? 'var(--royal-maroon)' : '#475569',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  + Add New Units
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustMode('SET')}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: adjustMode === 'SET' ? '1.5px solid var(--royal-maroon)' : '1px solid #cbd5e1',
                    background: adjustMode === 'SET' ? '#fdf2f2' : 'white',
                    color: adjustMode === 'SET' ? 'var(--royal-maroon)' : '#475569',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Set Exact Quantity
                </button>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', textTransform: 'uppercase', marginBottom: '6px' }}>
                  {adjustMode === 'ADD' ? 'Units to Add' : 'New Total Units'}
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Reason / Batch Note
                </label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Fresh batch prepared"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setAdjustItem(null)}
                  disabled={adjustSaving}
                  style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustSaving}
                  style={{ flex: 1, padding: '10px', borderRadius: '10px', border: 'none', background: 'var(--royal-maroon)', color: 'white', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  {adjustSaving ? <Loader2 size={15} className="animate-spin" /> : 'Confirm Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}} />
    </div>
  );
}

export default function InventoryPage() {
  return (
    <Suspense fallback={
      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="royal-card" style={{ padding: '16px', display: 'flex', gap: '14px', alignItems: 'center' }}>
              <Skeleton width="46px" height="46px" borderRadius="12px" />
              <div style={{ flex: 1 }}>
                <Skeleton width="65%" height="12px" style={{ marginBottom: '8px' }} />
                <Skeleton width="40%" height="22px" />
              </div>
            </div>
          ))}
        </div>
        {[1, 2, 3].map((row) => (
          <div key={row} className="royal-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Skeleton width="70px" height="70px" borderRadius="12px" />
            <div style={{ flex: 1 }}>
              <Skeleton width="45%" height="18px" style={{ marginBottom: '8px' }} />
              <Skeleton width="25%" height="12px" />
            </div>
            <Skeleton width="140px" height="38px" borderRadius="10px" />
          </div>
        ))}
      </div>
    }>
      <InventoryContent />
    </Suspense>
  );
}
