import { supabase, supabaseConfigured } from './supabase.js';
import { safeParseProfile } from './validation.js';

function ensureConfigured() {
  if (!supabaseConfigured) throw new Error('Add your Supabase URL and publishable key to .env first.');
}

function throwIfError(error) {
  if (error) throw new Error(error.message || 'The request failed.');
}

function mapProfile(row, role) {
  return {
    id: row.user_id,
    role,
    displayName: row.display_name,
    city: row.city,
    phone: row.phone,
    about: row.about || '',
    latitude: row.latitude,
    longitude: row.longitude,
    activities: row.activities || [],
    educationLevel: row.education_level,
    experienceYears: row.experience_years,
    availability: row.availability,
    avatarUrl: row.avatar_url || '',
    updatedAt: row.updated_at
  };
}

const parentColumns = 'user_id,display_name,avatar_url,city,about,phone,latitude,longitude,activities,updated_at';
const nannyColumns = 'user_id,display_name,avatar_url,city,about,phone,latitude,longitude,activities,education_level,experience_years,availability,updated_at';

const testNannyProfile = {
  id: 'test-nanny-profile',
  role: 'nanny',
  displayName: 'Maya Test Nanny',
  city: 'Tel Aviv',
  phone: '+972501234567',
  about: 'Warm, reliable test nanny profile for checking GeoNanny search, map markers, and profile details.',
  latitude: 32.0918,
  longitude: 34.7871,
  activities: ['Homework help', 'Park visits', 'Creative play'],
  educationLevel: 'Childcare certificate',
  experienceYears: 5,
  availability: 'Flexible',
  avatarUrl: '',
  updatedAt: new Date(0).toISOString()
};

const testNannyDetails = {
  ...testNannyProfile,
  referrals: [
    {
      name: 'Dana Reference',
      phone: '+972521112233',
      relationship: 'Former family',
      letter: 'Maya was dependable, gentle, and very communicative with our family throughout the childcare period.'
    }
  ]
};

function offsetCoordinates(userId, latitude, longitude) {
  const seed = [...userId].reduce((total, character) => total + character.charCodeAt(0), 0);
  const angle = ((seed * 137.508) % 360) * Math.PI / 180;
  const distance = 0.005 + (seed % 4) * 0.001;
  return {
    latitude: latitude + Math.sin(angle) * distance,
    longitude: longitude + Math.cos(angle) * distance
  };
}

async function currentAuthUser() {
  ensureConfigured();
  const { data, error } = await supabase.auth.getUser();
  throwIfError(error);
  return data.user;
}

export async function getCurrentUser() {
  const authUser = await currentAuthUser();
  if (!authUser) return null;
  const [{ data: parent, error: parentError }, { data: nanny, error: nannyError }] = await Promise.all([
    supabase.from('parents').select('*').eq('user_id', authUser.id).maybeSingle(),
    supabase.from('nannies').select('*').eq('user_id', authUser.id).maybeSingle()
  ]);
  throwIfError(parentError || nannyError);
  const identity = {
    id: authUser.id,
    email: authUser.email,
    name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'GeoNanny user',
    avatarUrl: authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || ''
  };
  const profile = parent || nanny;
  const role = parent ? 'parent' : nanny ? 'nanny' : null;
  if (!profile) return { ...identity, role: null };
  const complete = { ...identity, ...mapProfile(profile, role), avatarUrl: profile.avatar_url || identity.avatarUrl };
  if (role === 'parent') {
    const { data: children, error: childError } = await supabase.from('children').select('age,special_needs,allergies').eq('parent_user_id', authUser.id).order('id');
    throwIfError(childError);
    complete.children = children.map((child) => ({ age: child.age, specialNeeds: child.special_needs, allergies: child.allergies }));
  } else {
    const { data: referrals, error: referralError } = await supabase.from('referrals').select('name,phone,relationship,letter_text').eq('nanny_user_id', authUser.id).order('id');
    throwIfError(referralError);
    complete.referrals = referrals.map((item) => ({ ...item, letter: item.letter_text }));
  }
  return complete;
}

export async function signInWithGoogle() {
  ensureConfigured();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin }
  });
  throwIfError(error);
  return data;
}

export async function sendMagicLink(email) {
  ensureConfigured();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin }
  });
  throwIfError(error);
}

export function subscribeToAuth(callback) {
  if (!supabaseConfigured) return () => {};
  const { data } = supabase.auth.onAuthStateChange(() => callback());
  return () => data.subscription.unsubscribe();
}

export async function signOut() {
  ensureConfigured();
  const { error } = await supabase.auth.signOut();
  throwIfError(error);
}

export async function saveProfile(profile) {
  const parsed = safeParseProfile(profile);
  if (!parsed.success) throw new Error('Please review the profile details before continuing.');
  profile = parsed.data;
  const authUser = await currentAuthUser();
  if (!authUser) throw new Error('Please sign in again.');
  const location = offsetCoordinates(authUser.id, profile.latitude, profile.longitude);
  const row = {
    user_id: authUser.id,
    display_name: profile.displayName,
    avatar_url: authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || '',
    city: profile.city,
    phone: profile.phone,
    about: profile.about,
    latitude: location.latitude,
    longitude: location.longitude,
    activities: profile.activities
  };

  const { error: childDeleteError } = await supabase.from('children').delete().eq('parent_user_id', authUser.id);
  const { error: referralDeleteError } = await supabase.from('referrals').delete().eq('nanny_user_id', authUser.id);
  throwIfError(childDeleteError || referralDeleteError);

  if (profile.role === 'parent') {
    const { error: removeNannyError } = await supabase.from('nannies').delete().eq('user_id', authUser.id);
    throwIfError(removeNannyError);
    const { error: parentError } = await supabase.from('parents').upsert(row, { onConflict: 'user_id' });
    throwIfError(parentError);
    const children = profile.children.map((child) => ({ parent_user_id: authUser.id, age: child.age, special_needs: child.specialNeeds, allergies: child.allergies }));
    const { error: childError } = await supabase.from('children').insert(children);
    throwIfError(childError);
  } else {
    const { error: removeParentError } = await supabase.from('parents').delete().eq('user_id', authUser.id);
    throwIfError(removeParentError);
    const nannyRow = { ...row, education_level: profile.educationLevel, experience_years: profile.experienceYears, availability: profile.availability };
    const { error: nannyError } = await supabase.from('nannies').upsert(nannyRow, { onConflict: 'user_id' });
    throwIfError(nannyError);
    if (profile.referrals.length) {
      const referrals = profile.referrals.map((item) => ({ nanny_user_id: authUser.id, name: item.name, phone: item.phone, relationship: item.relationship, letter_text: item.letter }));
      const { error: referralError } = await supabase.from('referrals').insert(referrals);
      throwIfError(referralError);
    }
  }
  return getCurrentUser();
}

export async function listProfiles(role = 'all') {
  await currentAuthUser();
  const requests = [];
  if (role === 'all' || role === 'parent') requests.push(supabase.from('parents').select(parentColumns).order('updated_at', { ascending: false }));
  if (role === 'all' || role === 'nanny') requests.push(supabase.from('nannies').select(nannyColumns).order('updated_at', { ascending: false }));
  const results = await Promise.all(requests);
  const firstError = results.find((result) => result.error)?.error;
  throwIfError(firstError);
  const { data: authData } = await supabase.auth.getUser();
  const rows = [];
  if (role === 'all' || role === 'parent') rows.push(...results.shift().data.map((row) => mapProfile(row, 'parent')));
  if (role === 'all' || role === 'nanny') rows.push(...results.shift().data.map((row) => mapProfile(row, 'nanny')));
  if (role === 'all' || role === 'nanny') rows.push(testNannyProfile);
  return rows
    .filter((row) => row.id !== authData.user?.id)
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
}

export async function getProfile(profileId) {
  await currentAuthUser();
  if (profileId === testNannyProfile.id) return testNannyDetails;
  const [{ data: parent, error: parentError }, { data: nanny, error: nannyError }] = await Promise.all([
    supabase.from('parents').select('*').eq('user_id', profileId).maybeSingle(),
    supabase.from('nannies').select('*').eq('user_id', profileId).maybeSingle()
  ]);
  throwIfError(parentError || nannyError);
  const row = parent || nanny;
  if (!row) throw new Error('Profile not found.');
  const profile = mapProfile(row, parent ? 'parent' : 'nanny');
  if (profile.role === 'parent') {
    const { data, error: childError } = await supabase.from('children').select('age,special_needs,allergies').eq('parent_user_id', profileId).order('id');
    throwIfError(childError);
    profile.children = data.map((child) => ({ age: child.age, specialNeeds: child.special_needs, allergies: child.allergies }));
  } else {
    const { data, error: referralError } = await supabase.from('referrals').select('name,phone,relationship,letter_text').eq('nanny_user_id', profileId).order('id');
    throwIfError(referralError);
    profile.referrals = data.map((item) => ({ ...item, letter: item.letter_text }));
  }
  return profile;
}
