import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cgksnbfhmbwozuadqouf.supabase.co';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function findVendorByEmail(supabaseAdmin: ReturnType<typeof getAdminClient>, email: string) {
  const { data: exact } = await supabaseAdmin
    .from('vendors')
    .select('id, status, primary_email, primary_phone, brand_name, business_name')
    .ilike('primary_email', email)
    .limit(1);

  if (exact && exact.length > 0) return exact[0];

  let altEmail = '';
  if (email.endsWith('@gmmail.com')) {
    altEmail = email.replace('@gmmail.com', '@gmail.com');
  } else if (email.endsWith('@gmail.com')) {
    altEmail = email.replace('@gmail.com', '@gmmail.com');
  }

  if (altEmail) {
    const { data: alt } = await supabaseAdmin
      .from('vendors')
      .select('id, status, primary_email, primary_phone, brand_name, business_name')
      .ilike('primary_email', altEmail)
      .limit(1);
    if (alt && alt.length > 0) return alt[0];
  }

  return null;
}

/**
 * Authenticated vendor membership healing & status check endpoint.
 * SECURITY CONTRACT:
 * - NEVER mutates passwords or creates auth users from unauthenticated requests.
 * - Authenticated callers (with a valid Supabase Bearer token) may heal missing
 *   profiles / vendor_members links ONLY for their own verified auth email.
 * - Unauthenticated callers receive only account approval status or a generic 401 error.
 */
export async function POST(request: NextRequest) {
  try {
    if (!serviceRoleKey) {
      return NextResponse.json({ success: false, error: 'Server configuration error' }, { status: 500 });
    }

    const body = await request.json().catch(() => ({}));
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const supabaseAdmin = getAdminClient();

    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
      if (authErr || !authData?.user) {
        return NextResponse.json({ success: false, error: 'Invalid or expired session' }, { status: 401 });
      }

      const authUser = authData.user;
      const verifiedEmail = (authUser.email || '').trim().toLowerCase();
      if (!verifiedEmail) {
        return NextResponse.json({ success: false, error: 'Verified email required' }, { status: 400 });
      }

      const vendor = await findVendorByEmail(supabaseAdmin, verifiedEmail);
      if (!vendor) {
        return NextResponse.json(
          { success: false, error: 'No vendor store found registered with this email address.' },
          { status: 404 }
        );
      }

      if (vendor.status === 'PENDING' || vendor.status === 'REJECTED' || vendor.status === 'SUSPENDED') {
        return NextResponse.json({
          success: false,
          status: vendor.status,
          error:
            vendor.status === 'PENDING'
              ? 'Your store registration is currently pending admin approval. You will be able to access the dashboard once approved.'
              : `Your vendor account status is ${vendor.status}. Please contact support.`,
        }, { status: 403 });
      }

      const { error: profileErr } = await supabaseAdmin.from('profiles').upsert({
        id: authUser.id,
        email: verifiedEmail,
        full_name: vendor.brand_name || vendor.business_name || 'Vendor Partner',
        phone: vendor.primary_phone || '',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      if (profileErr) {
        console.error('[Auth Resolve] profiles upsert error:', profileErr.message);
      }

      const { data: members } = await supabaseAdmin
        .from('vendor_members')
        .select('id')
        .eq('vendor_id', vendor.id)
        .eq('user_id', authUser.id);

      if (!members || members.length === 0) {
        await supabaseAdmin.from('vendor_members').insert({
          vendor_id: vendor.id,
          user_id: authUser.id,
          member_role: 'OWNER',
        });
      }

      return NextResponse.json({
        success: true,
        resolved: true,
        vendorId: vendor.id,
        vendorName: vendor.brand_name || vendor.business_name,
        status: vendor.status,
      });
    }

    // Unauthenticated pre-check: read-only status lookup (never resets passwords)
    if (!rawEmail) {
      return NextResponse.json({ success: false, error: 'Email is required' }, { status: 400 });
    }

    const vendor = await findVendorByEmail(supabaseAdmin, rawEmail.toLowerCase());
    if (!vendor) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (vendor.status === 'PENDING') {
      return NextResponse.json({
        success: false,
        status: 'PENDING',
        error: 'Your store registration is currently pending admin approval. You will be able to access the dashboard once approved.',
      }, { status: 403 });
    }

    if (vendor.status === 'REJECTED' || vendor.status === 'SUSPENDED') {
      return NextResponse.json({
        success: false,
        status: vendor.status,
        error: `Your vendor account status is ${vendor.status}. Please contact support.`,
      }, { status: 403 });
    }

    return NextResponse.json({
      success: false,
      status: vendor.status,
      error: 'Invalid email or password. Please verify your credentials or reset your password.',
    }, { status: 401 });
  } catch (err: unknown) {
    console.error('[Auth Resolve Exception]:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error during auth check' },
      { status: 500 }
    );
  }
}
