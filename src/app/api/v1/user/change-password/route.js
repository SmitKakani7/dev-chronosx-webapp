import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseClient';
import { verifyPassword, hashPassword } from '@/lib/passwordSecurity';

export const dynamic = 'force-dynamic';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
    return new Response(null, {
        status: 204,
        headers: corsHeaders,
    });
}

export async function POST(request) {
    try {
        if (!supabaseAdmin) {
            return NextResponse.json(
                { error: 'Supabase server configuration is missing.' },
                { status: 500, headers: corsHeaders }
            );
        }

        const body = await request.json();
        const { userId, email, currentPassword, newPassword } = body;

        if (!userId && !email) {
            return NextResponse.json(
                { error: 'User identifier is required.' },
                { status: 400, headers: corsHeaders }
            );
        }

        if (!currentPassword) {
            return NextResponse.json(
                { error: 'Current password is required.' },
                { status: 400, headers: corsHeaders }
            );
        }

        if (!newPassword || newPassword.length < 8) {
            return NextResponse.json(
                { error: 'New password must be at least 8 characters long.' },
                { status: 400, headers: corsHeaders }
            );
        }

        // Fetch user from Supabase database
        let users = [];
        if (userId && typeof userId === 'string' && userId.trim() && userId !== 'undefined' && userId !== 'null') {
            const { data } = await supabaseAdmin
                .from('users')
                .select('id, email, hashed_password')
                .eq('id', userId.trim());
            if (data && data.length > 0) users = data;
        }
        if (users.length === 0 && email && typeof email === 'string' && email.trim()) {
            const { data } = await supabaseAdmin
                .from('users')
                .select('id, email, hashed_password')
                .eq('email', email.trim().toLowerCase());
            if (data && data.length > 0) users = data;
        }
        if (!users || users.length === 0) {
            return NextResponse.json(
                { error: 'User account not found.' },
                { status: 404, headers: corsHeaders }
            );
        }

        const user = users[0];

        // Verify current password with SHA-256 pre-hashed bcrypt (matching backend app.core.security)
        let isMatch = false;
        if (user.hashed_password) {
            isMatch = verifyPassword(currentPassword, user.hashed_password);
        }

        // Additional fallback: if user account is configured in Supabase Auth, verify via Supabase Auth
        if (!isMatch && supabaseAdmin?.auth && user.email) {
            try {
                const { data: authData, error: authErr } = await supabaseAdmin.auth.signInWithPassword({
                    email: user.email,
                    password: currentPassword,
                });
                if (authData?.user && !authErr) {
                    isMatch = true;
                }
            } catch (_) {}
        }

        if (!isMatch) {
            return NextResponse.json(
                { error: 'Incorrect current password. Please try again.' },
                { status: 400, headers: corsHeaders }
            );
        }

        // Hash the new password with SHA-256 pre-hash + bcrypt (matching backend app.core.security standard)
        const newHashedPassword = hashPassword(newPassword);

        // Update hashed_password in database
        const { error: updateErr } = await supabaseAdmin
            .from('users')
            .update({
                hashed_password: newHashedPassword,
                updated_at: new Date().toISOString(),
            })
            .eq('id', user.id);

        if (updateErr) {
            throw updateErr;
        }

        try {
            if (supabaseAdmin?.auth?.admin && user.id) {
                await supabaseAdmin.auth.admin.updateUserById(user.id, { password: newPassword });
            }
        } catch (_) {}

        return NextResponse.json(
            { success: true, message: 'Password updated successfully.' },
            { headers: corsHeaders }
        );
    } catch (err) {
        console.error('API Error in change-password endpoint:', err);
        return NextResponse.json(
            { error: err?.message || 'Failed to update password. Please try again.' },
            { status: 500, headers: corsHeaders }
        );
    }
}
