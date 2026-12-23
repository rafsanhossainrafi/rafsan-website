import {createClient} from "@supabase/supabase-js";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabase=(url&&key)?createClient(url,key):null; // null = Demo Mode
export const isDemo=!supabase;
export const ADMIN_EMAIL=(process.env.NEXT_PUBLIC_ADMIN_EMAIL||"rafirafsanhossain@gmail.com").toLowerCase();
// Supabase Auth ready: when NEXT_PUBLIC_SUPABASE_URL/ANON_KEY are set, use
// supabase.auth.signUp({email,password}) -> email verification link/code,
// supabase.auth.signInWithPassword, supabase.auth.resetPasswordForEmail,
// supabase.auth.signOut. Change email: supabase.auth.updateUser({email})
// sends a confirmation to the new address (profiles.email then syncs via
// trigger); change password: re-authenticate with the current password,
// then supabase.auth.updateUser({password}). Login return target is the
// validated ?next= path. Orders keyed by auth user id; Upcoming courses
// use status 'Pre-enrolled', free courses approve instantly.
// Without env keys the site runs in labelled Demo Mode (browser storage).
// OAuth: supabase.auth.signInWithOAuth({provider:"google"|"facebook",
// options:{redirectTo:origin+"/login?next=..."}}). Enable each provider in
// Supabase Dashboard > Authentication > Providers and allow-list the site
// /login redirect URLs (see SETUP-GUIDE-Bangla.md). Until env keys/providers
// are set, buttons stay Demo-labelled and create no account.
