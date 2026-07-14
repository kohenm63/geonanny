import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Baby, BookOpen, BriefcaseBusiness, ChevronRight, Filter, LogOut, Map, Search, ShieldCheck, X } from 'lucide-react';
import { getProfile, listProfiles, signOut } from '../api.js';

const defaultCenter = [32.0853, 34.7818];

function markerIcon(role, isSelf = false) {
  const label = role === 'nanny' ? 'N' : 'P';
  return L.divIcon({
    className: 'custom-marker-shell',
    html: `<div class="map-marker ${role}${isSelf ? ' self' : ''}"><span class="marker-face"><i></i><b></b></span><em>${label}</em></div>`,
    iconSize: [54, 58],
    iconAnchor: [27, 56]
  });
}

function FitMap({ profiles }) {
  const map = useMap();
  useEffect(() => {
    if (!profiles.length) return;
    const bounds = L.latLngBounds(profiles.map((item) => [item.latitude, item.longitude]));
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 13 });
  }, [profiles, map]);
  return null;
}

export default function Dashboard({ user, setUser, notice, clearNotice }) {
  const [profiles, setProfiles] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listProfiles(roleFilter).then(setProfiles).finally(() => setLoading(false));
  }, [roleFilter]);

  const visible = useMemo(() => profiles.filter((profile) => {
    const text = `${profile.displayName} ${profile.city} ${profile.activities.join(' ')}`.toLowerCase();
    return text.includes(search.toLowerCase());
  }), [profiles, search]);

  const currentUserMarker = useMemo(() => {
    if (!user.role || typeof user.latitude !== 'number' || typeof user.longitude !== 'number') return null;
    if (roleFilter !== 'all' && roleFilter !== user.role) return null;
    const text = `${user.displayName || user.name || ''} ${user.city || ''} ${(user.activities || []).join(' ')}`.toLowerCase();
    if (search && !text.includes(search.toLowerCase())) return null;
    return { ...user, displayName: user.displayName || user.name || 'Your profile' };
  }, [roleFilter, search, user]);

  const mapProfiles = useMemo(() => {
    if (!currentUserMarker) return visible;
    return [currentUserMarker, ...visible.filter((profile) => profile.id !== currentUserMarker.id)];
  }, [currentUserMarker, visible]);

  async function openProfile(profile) {
    setSelected(profile); setDetails(null);
    const full = await getProfile(profile.id);
    setDetails(full);
  }

  async function logout() {
    await signOut();
    setUser(null);
  }

  return (
    <div className="app-shell">
      <header className="topbar"><a className="brand" href="/"><span className="logo-mark">G</span>GeoNanny</a><nav><button className="active"><Map size={18} />Discover</button><button><BookOpen size={18} />Safety</button></nav><div className="account"><div className="avatar">{user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.displayName[0]}</div><div><strong>{user.displayName}</strong><span>{user.role}</span></div><button className="icon-button" onClick={logout} title="Sign out"><LogOut size={18} /></button></div></header>
      {notice && <div className="toast">{notice}<button onClick={clearNotice}><X size={16} /></button></div>}
      <main className="dashboard">
        <aside className="results-panel">
          <div className="results-heading"><div><span className="eyebrow">Nearby connections</span><h1>Find your right match</h1></div><button className="icon-button"><Filter size={19} /></button></div>
          <div className="search-box"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by city or activity" /></div>
          <div className="segmented"><button className={roleFilter === 'all' ? 'active' : ''} onClick={() => setRoleFilter('all')}><Map size={16} />All</button><button className={roleFilter === 'nanny' ? 'active' : ''} onClick={() => setRoleFilter('nanny')}><BriefcaseBusiness size={16} />Nannies</button><button className={roleFilter === 'parent' ? 'active' : ''} onClick={() => setRoleFilter('parent')}><Baby size={16} />Families</button></div>
          <div className="result-count"><span>{visible.length} {roleFilter === 'all' ? 'people' : roleFilter === 'nanny' ? 'nannies' : 'families'} nearby</span><span>Map locations are approximate</span></div>
          <div className="profile-list">{loading ? <p className="empty-state">Loading profiles…</p> : visible.length ? visible.map((profile) => <button key={profile.id} className={`profile-card ${selected?.id === profile.id ? 'selected' : ''}`} onClick={() => openProfile(profile)}><div className={`profile-avatar ${profile.role}`}>{profile.avatarUrl ? <img src={profile.avatarUrl} alt="" /> : profile.displayName[0]}</div><div className="profile-summary"><strong>{profile.displayName}</strong><span>{profile.city} · {profile.role === 'nanny' ? `${profile.experienceYears} years` : 'Family'}</span><p>{profile.about}</p><div className="mini-chips">{profile.activities.slice(0, 2).map((item) => <i key={item}>{item}</i>)}</div></div><ChevronRight size={19} /></button>) : <p className="empty-state">No matches found. Try a broader search.</p>}</div>
        </aside>
        <section className="map-panel">
          <MapContainer center={defaultCenter} zoom={11} zoomControl={false} className="map-container"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />{mapProfiles.map((profile) => {
            const isSelf = profile.id === user.id;
            return <Marker key={isSelf ? `self-${profile.id}` : profile.id} position={[profile.latitude, profile.longitude]} icon={markerIcon(profile.role, isSelf)} eventHandlers={isSelf ? {} : { click: () => openProfile(profile) }}><Popup><strong>{isSelf ? 'Your profile' : profile.displayName}</strong><br />{profile.city}</Popup></Marker>;
          })}<FitMap profiles={mapProfiles} /></MapContainer>
          <div className="map-legend"><span><i className="legend-marker nanny" />Nanny</span><span><i className="legend-marker parent" />Parent</span><span><i className="legend-self" />You</span><span><ShieldCheck size={15} />Approximate locations</span></div>
        </section>
        {selected && <aside className="detail-panel"><button className="close-detail" onClick={() => setSelected(null)}><X /></button><div className={`large-avatar ${selected.role}`}>{selected.displayName[0]}</div><span className="role-pill">{selected.role}</span><h2>{selected.displayName}</h2><p className="location-line">{selected.city}</p>{!details ? <p>Loading details…</p> : <><p className="detail-about">{details.about}</p>{details.role === 'nanny' ? <div className="fact-grid"><div><span>Experience</span><strong>{details.experienceYears} years</strong></div><div><span>Education</span><strong>{details.educationLevel}</strong></div><div><span>Availability</span><strong>{details.availability}</strong></div></div> : <div className="fact-grid"><div><span>Children</span><strong>{details.children.length}</strong></div><div><span>Ages</span><strong>{details.children.map((child) => child.age).join(', ')}</strong></div></div>}<h3>Activities</h3><div className="mini-chips detail-chips">{details.activities.map((item) => <i key={item}>{item}</i>)}</div>{details.role === 'nanny' && <><h3>References</h3>{details.referrals.map((reference, index) => <div className="reference" key={index}><strong>{reference.name}</strong><span>{reference.relationship}</span><p>“{reference.letter}”</p><a href={`tel:${reference.phone}`}>Call {reference.phone}</a></div>)}</>}<a className="button primary full contact-button" href={`tel:${details.phone}`}>Call {details.displayName}</a></>}</aside>}
      </main>
    </div>
  );
}
