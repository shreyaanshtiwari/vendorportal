import { NextRequest, NextResponse } from 'next/server';

interface VendorNotification {
    id?: string;
    vendor_id?: string;
    time?: string;
    created_at?: string;
    is_read?: boolean;
    [key: string]: unknown;
}

const supabaseRestUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cgksnbfhmbwozuadqouf.supabase.co';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function formatRelativeTime(dateStr?: string): string {
    if (!dateStr) return 'Recently';
    try {
        const diffMs = Date.now() - new Date(dateStr).getTime();
        const diffMins = Math.floor(diffMs / (60 * 1000));
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        const diffDays = Math.floor(diffHours / 24);
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    } catch {
        return 'Recently';
    }
}

async function resolveAuthenticatedVendor(request: NextRequest, requestedVendorId?: string | null): Promise<{ vendorId: string } | { error: NextResponse }> {
    if (!serviceRoleKey) {
        return { error: NextResponse.json({ error: 'Server configuration error' }, { status: 500 }) };
    }

    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
    }

    const userRes = await fetch(`${supabaseRestUrl}/auth/v1/user`, {
        headers: {
            'apikey': serviceRoleKey,
            'Authorization': `Bearer ${token}`,
        },
        cache: 'no-store',
    });
    if (!userRes.ok) {
        return { error: NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 }) };
    }

    const userData = await userRes.json().catch(() => null);
    const userId = userData?.id;
    if (!userId) {
        return { error: NextResponse.json({ error: 'Invalid user identity' }, { status: 401 }) };
    }

    const memberRes = await fetch(
        `${supabaseRestUrl}/rest/v1/vendor_members?user_id=eq.${encodeURIComponent(userId)}&select=vendor_id,member_role`,
        {
            headers: {
                'apikey': serviceRoleKey,
                'Authorization': `Bearer ${serviceRoleKey}`,
            },
            cache: 'no-store',
        }
    );

    if (!memberRes.ok) {
        return { error: NextResponse.json({ error: 'Failed to verify vendor access' }, { status: 403 }) };
    }

    const members: Array<{ vendor_id: string }> = await memberRes.json().catch(() => []);
    if (!Array.isArray(members) || members.length === 0) {
        return { error: NextResponse.json({ error: 'Vendor membership required' }, { status: 403 }) };
    }

    const allowedIds = members.map((m) => m.vendor_id).filter(Boolean);
    if (requestedVendorId) {
        if (!allowedIds.includes(requestedVendorId)) {
            return { error: NextResponse.json({ error: 'Access denied for requested vendor' }, { status: 403 }) };
        }
        return { vendorId: requestedVendorId };
    }

    return { vendorId: allowedIds[0] };
}

export async function GET(request: NextRequest) {
    try {
        const requestedVendorId = request.headers.get('X-Vendor-Id') || request.nextUrl.searchParams.get('vendorId');
        const auth = await resolveAuthenticatedVendor(request, requestedVendorId);
        if ('error' in auth) return auth.error;
        const vendorId = auth.vendorId;

        const res = await fetch(`${supabaseRestUrl}/rest/v1/site_configs?id=eq.vendor_notifications&select=*&limit=1`, {
            headers: {
                'apikey': serviceRoleKey,
                'Authorization': `Bearer ${serviceRoleKey}`
            },
            cache: 'no-store'
        });

        let allNotifs: VendorNotification[] = [];
        if (res.ok) {
            const rows = await res.json();
            allNotifs = rows[0]?.published_config?.notifications || [];
        }

        const filtered = allNotifs
            .filter((n) => !n.vendor_id || n.vendor_id === vendorId)
            .map((n: any) => {
                const readBy = Array.isArray(n.read_by_vendors) ? n.read_by_vendors : [];
                const isReadForVendor = !n.vendor_id
                    ? readBy.includes(vendorId) || Boolean(n.is_read)
                    : Boolean(n.is_read);
                return {
                    ...n,
                    is_read: isReadForVendor,
                    time: n.time && n.time !== 'Recently' && n.time !== 'Just now' ? n.time : formatRelativeTime(n.created_at)
                };
            });

        const unreadCount = filtered.filter((n) => !n.is_read).length;

        const response = NextResponse.json(filtered, { status: 200 });
        response.headers.set('X-Unread-Count', String(unreadCount));
        response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        return response;
    } catch (err: unknown) {
        console.error('[VENDOR_NOTIFICATIONS_GET_ERR]', err);
        return NextResponse.json({ error: 'Failed to load notifications' }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json().catch(() => ({}));
        const requestedVendorId = request.headers.get('X-Vendor-Id') || (typeof body.vendorId === 'string' ? body.vendorId : null);
        const auth = await resolveAuthenticatedVendor(request, requestedVendorId);
        if ('error' in auth) return auth.error;
        const vendorId = auth.vendorId;

        const notifId = body.id || body.notifId;
        const markAllRead = Boolean(body.markAllRead);

        const res = await fetch(`${supabaseRestUrl}/rest/v1/site_configs?id=eq.vendor_notifications&select=*&limit=1`, {
            headers: {
                'apikey': serviceRoleKey,
                'Authorization': `Bearer ${serviceRoleKey}`
            },
            cache: 'no-store'
        });

        if (!res.ok) {
            return NextResponse.json({ error: 'Config not found' }, { status: 404 });
        }

        const rows = await res.json();
        let allNotifs: VendorNotification[] = rows[0]?.published_config?.notifications || [];

        allNotifs = allNotifs.map((n: any) => {
            const belongsToVendor = !n.vendor_id || n.vendor_id === vendorId;
            if (!belongsToVendor) return n;

            if (markAllRead || (notifId && n.id === notifId)) {
                if (!n.vendor_id) {
                    const prev = Array.isArray(n.read_by_vendors) ? n.read_by_vendors : [];
                    const read_by_vendors = prev.includes(vendorId) ? prev : [...prev, vendorId];
                    return { ...n, read_by_vendors };
                }
                return { ...n, is_read: true };
            }
            return n;
        });

        const patchRes = await fetch(`${supabaseRestUrl}/rest/v1/site_configs?id=eq.vendor_notifications`, {
            method: 'PATCH',
            headers: {
                'apikey': serviceRoleKey,
                'Authorization': `Bearer ${serviceRoleKey}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
                published_config: { notifications: allNotifs },
                updated_at: new Date().toISOString()
            })
        });

        if (!patchRes.ok) {
            return NextResponse.json({ error: 'Failed to persist notification update' }, { status: 502 });
        }

        return NextResponse.json({ success: true, message: 'Notification marked as read' }, { status: 200 });
    } catch (err: unknown) {
        console.error('[VENDOR_NOTIFICATIONS_PATCH_ERR]', err);
        return NextResponse.json({ error: 'Failed to update notification' }, { status: 500 });
    }
}
