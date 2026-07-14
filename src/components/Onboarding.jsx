import { useMemo, useState } from 'react';
import { Baby, BriefcaseBusiness, Check, ChevronLeft, LocateFixed, Plus, Trash2 } from 'lucide-react';
import { saveProfile } from '../api.js';

const activities = ['Arts & crafts', 'Reading', 'Music', 'Outdoor play', 'Sports', 'Homework help', 'Cooking', 'Board games', 'Language practice', 'Sensory play'];
const initialChild = { age: 5, specialNeeds: '', allergies: '' };
const initialReferral = { name: '', phone: '', relationship: '', letter: '' };

export default function Onboarding({ user, onComplete }) {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    displayName: user.name || '', city: '', phone: '', about: '', latitude: 32.0853, longitude: 34.7818,
    activities: [], children: [{ ...initialChild }], educationLevel: 'Childcare certificate', experienceYears: 1,
    availability: 'Flexible', referrals: [{ ...initialReferral }]
  });

  const progress = useMemo(() => `${Math.round((step / 3) * 100)}%`, [step]);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateList = (key, index, field, value) => update(key, form[key].map((item, i) => i === index ? { ...item, [field]: value } : item));

  function useLocation() {
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => setForm((current) => ({ ...current, latitude: coords.latitude, longitude: coords.longitude })),
      () => setError('Location access was unavailable. The default map center is being used; you can continue.')
    );
  }

  function toggleActivity(activity) {
    update('activities', form.activities.includes(activity) ? form.activities.filter((item) => item !== activity) : [...form.activities, activity]);
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = { ...form, role, experienceYears: Number(form.experienceYears), children: form.children.map((child) => ({ ...child, age: Number(child.age) })) };
      if (role === 'parent') delete payload.referrals;
      if (role === 'nanny') delete payload.children;
      const completed = await saveProfile(payload);
      onComplete(completed);
    } catch (submissionError) {
      setError(submissionError.message);
      setSaving(false);
    }
  }

  return (
    <main className="onboarding-shell">
      <header><a className="brand" href="/"><span className="logo-mark">G</span>GeoNanny</a><span>Profile setup</span></header>
      <div className="progress-track"><i style={{ width: progress }} /></div>
      <form className="onboarding-card" onSubmit={submit}>
        <div className="step-label">Step {step} of 3</div>
        {step === 1 && <>
          <h1>How will you use GeoNanny?</h1><p>Choose one profile type. You can complete the details in the next steps.</p>
          <div className="role-grid">
            <button type="button" className={`role-card ${role === 'parent' ? 'selected' : ''}`} onClick={() => setRole('parent')}><Baby /><strong>I’m a parent</strong><span>I’m looking for trusted childcare near my family.</span>{role === 'parent' && <b><Check size={16} /></b>}</button>
            <button type="button" className={`role-card ${role === 'nanny' ? 'selected' : ''}`} onClick={() => setRole('nanny')}><BriefcaseBusiness /><strong>I’m a nanny</strong><span>I want to connect with nearby families.</span>{role === 'nanny' && <b><Check size={16} /></b>}</button>
          </div>
        </>}
        {step === 2 && <>
          <h1>Tell us the essentials.</h1><p>This information helps people understand who they may be connecting with.</p>
          <div className="form-grid">
            <label>Display name<input required value={form.displayName} onChange={(e) => update('displayName', e.target.value)} /></label>
            <label>City or neighborhood<input required value={form.city} onChange={(e) => update('city', e.target.value)} placeholder="e.g. Tel Aviv" /></label>
            <label>Phone number<input required type="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="050-000-0000" /></label>
            <label className="full-field">About you<textarea value={form.about} onChange={(e) => update('about', e.target.value)} placeholder="Share a little about your routine, expectations, or childcare style." /></label>
          </div>
          <button type="button" className="location-button" onClick={useLocation}><LocateFixed size={18} />Use my current approximate location</button>
          <p className="privacy-note">Only a nearby, offset location appears publicly on the map—never your exact pin.</p>
        </>}
        {step === 3 && <>
          <h1>{role === 'parent' ? 'What does your family need?' : 'Show families your experience.'}</h1>
          {role === 'parent' ? <div className="repeat-list">
            {form.children.map((child, index) => <div className="repeat-card" key={index}><div className="repeat-heading"><strong>Child {index + 1}</strong>{form.children.length > 1 && <button type="button" onClick={() => update('children', form.children.filter((_, i) => i !== index))}><Trash2 size={17} /></button>}</div><div className="form-grid"><label>Age<input required type="number" min="0" max="18" value={child.age} onChange={(e) => updateList('children', index, 'age', e.target.value)} /></label><label>Allergies<input value={child.allergies} onChange={(e) => updateList('children', index, 'allergies', e.target.value)} placeholder="None, peanuts…" /></label><label className="full-field">Special needs or accommodations<textarea value={child.specialNeeds} onChange={(e) => updateList('children', index, 'specialNeeds', e.target.value)} placeholder="Optional" /></label></div></div>)}
            <button type="button" className="text-button" onClick={() => update('children', [...form.children, { ...initialChild }])}><Plus size={17} />Add another child</button>
          </div> : <>
            <div className="form-grid"><label>Education level<select value={form.educationLevel} onChange={(e) => update('educationLevel', e.target.value)}><option>High school</option><option>Childcare certificate</option><option>College</option><option>Bachelor’s degree</option><option>Master’s degree</option><option>Other</option></select></label><label>Years of experience<input type="number" min="0" max="60" value={form.experienceYears} onChange={(e) => update('experienceYears', e.target.value)} /></label><label>Availability<select value={form.availability} onChange={(e) => update('availability', e.target.value)}><option>Weekdays</option><option>Evenings</option><option>Weekends</option><option>Live-in</option><option>Flexible</option></select></label></div>
            <h3 className="section-title">Reference contacts & letters</h3>
            {form.referrals.map((referral, index) => <div className="repeat-card" key={index}><div className="repeat-heading"><strong>Reference {index + 1}</strong>{form.referrals.length > 1 && <button type="button" onClick={() => update('referrals', form.referrals.filter((_, i) => i !== index))}><Trash2 size={17} /></button>}</div><div className="form-grid"><label>Reference name<input required value={referral.name} onChange={(e) => updateList('referrals', index, 'name', e.target.value)} /></label><label>Phone parents may call<input required type="tel" value={referral.phone} onChange={(e) => updateList('referrals', index, 'phone', e.target.value)} /></label><label>Relationship<input required value={referral.relationship} onChange={(e) => updateList('referrals', index, 'relationship', e.target.value)} placeholder="Previous employer" /></label><label className="full-field">Reference letter<textarea required minLength="20" value={referral.letter} onChange={(e) => updateList('referrals', index, 'letter', e.target.value)} placeholder="Paste the reference letter or written recommendation here." /></label></div></div>)}
            {form.referrals.length < 5 && <button type="button" className="text-button" onClick={() => update('referrals', [...form.referrals, { ...initialReferral }])}><Plus size={17} />Add another reference</button>}
          </>}
          <h3 className="section-title">Preferred activities</h3><div className="chip-picker">{activities.map((activity) => <button type="button" key={activity} className={form.activities.includes(activity) ? 'active' : ''} onClick={() => toggleActivity(activity)}>{form.activities.includes(activity) && <Check size={14} />}{activity}</button>)}</div>
        </>}
        {error && <div className="error-message">{error}</div>}
        <footer className="form-actions">{step > 1 && <button type="button" className="button secondary" onClick={() => setStep(step - 1)}><ChevronLeft size={18} />Back</button>}<button type={step === 3 ? 'submit' : 'button'} disabled={(step === 1 && !role) || saving} className="button primary" onClick={() => step < 3 && setStep(step + 1)}>{saving ? 'Saving…' : step === 3 ? 'Complete profile' : 'Continue'}</button></footer>
      </form>
    </main>
  );
}
