import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { fetchApi } from '../lib/api';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { Building2, Check, User } from 'lucide-react';
import { PageTitle } from '../components/PageTitle';
import { ThemeToggle } from '../components/ThemeToggle';

const ROLES = [
  { role: 'HOSPITAL', title: 'Hospital staff', text: 'Submit discharge bills and run the adjudication agent.', icon: Building2 },
  { role: 'PATIENT', title: 'Patient', text: 'See claims filed against your policy and check a bill yourself.', icon: User }
] as const;

/** One-time step after first sign-in: the backend needs every account to be a hospital or a patient. */
export function AccountSetup() {
  const navigate = useNavigate();
  // Never pre-selected: the choice is permanent, so it has to be made here, on purpose.
  const [role, setRole] = useState<'HOSPITAL' | 'PATIENT' | ''>('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [patientId, setPatientId] = useState('');
  const [hospitalOrg, setHospitalOrg] = useState('Apollo Hospitals');
  const [customOrg, setCustomOrg] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [codeRequired, setCodeRequired] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) return navigate('/login', { replace: true });
      fetchApi('/api/me')
        .then(me => {
          // Already set up? Then there is nothing to do here.
          if (me.profile) return navigate('/dashboard', { replace: true });
          setCodeRequired(Boolean(me.hospital_code_required));
        })
        .catch(() => {});
    });
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const selectedOrg = hospitalOrg === 'OTHER' ? customOrg.trim() : hospitalOrg;
      await fetchApi('/api/me/profile', {
        method: 'POST',
        body: JSON.stringify(
          role === 'PATIENT'
            ? { role, policy_number: policyNumber.trim(), patient_id: patientId.trim() }
            : {
                role,
                hospital_org: selectedOrg || 'CareClaim General Hospital',
                access_code: accessCode.trim() || undefined,
              }
        )
      });
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      // The server asks for a code this page did not know about (its first
      // request failed, or was still out): show the field to enter it in.
      if (err.status === 403 && role === 'HOSPITAL') setCodeRequired(true);
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-bone relative">
      <PageTitle>Set up your account</PageTitle>
      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-lg bg-paper p-6 md:p-8 rounded-xl border border-rule space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-ink-soft">
            <span>Account setup</span>
            <span className="font-serif text-sm text-pine-deep">CareClaim AI</span>
          </div>
          <h1 className="text-3xl font-serif text-pine-deep">Choose your role</h1>
          <p className="text-sm text-ink-soft">
            Data is separated by account type. This choice is permanent for this login.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ROLES.map(r => {
            const Icon = r.icon;
            const selected = role === r.role;
            return (
              <button
                key={r.role}
                type="button"
                aria-pressed={selected}
                onClick={() => setRole(r.role)}
                className={`text-left p-4 rounded-xl border transition-colors duration-150 cursor-pointer ${
                  selected
                    ? 'border-pine bg-pine/5'
                    : 'border-rule bg-bone hover:border-ink-soft/40'
                }`}
              >
                <div className="font-medium text-pine-deep flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Icon size={16} strokeWidth={1.5} className={selected ? 'text-pine' : 'text-ink-soft'} />
                    {r.title}
                  </span>
                  {selected && <Check size={16} strokeWidth={1.5} className="text-pine" />}
                </div>
                <div className="text-xs text-ink-soft mt-1.5 leading-relaxed">{r.text}</div>
              </button>
            );
          })}
        </div>

        {role === 'HOSPITAL' && (
          <div className="space-y-4 pt-4 border-t border-rule">
            <div>
              <label htmlFor="setup-hospital-org" className="field-label">
                Hospital or organization
              </label>
              <select
                id="setup-hospital-org"
                value={hospitalOrg}
                onChange={e => setHospitalOrg(e.target.value)}
                className="field font-sans"
              >
                <option value="Apollo Hospitals">Apollo Hospitals</option>
                <option value="Max Healthcare">Max Healthcare</option>
                <option value="Fortis Hospital">Fortis Hospital</option>
                <option value="CareClaim General Hospital">CareClaim General Hospital</option>
                <option value="OTHER">Other organization…</option>
              </select>
              <p className="text-xs text-ink-soft mt-1.5">
                Staff in the same organization share intake queues and dispute reviews.
              </p>
            </div>

            {hospitalOrg === 'OTHER' && (
              <div>
                <label htmlFor="setup-custom-org" className="field-label">
                  Organization name
                </label>
                <input
                  id="setup-custom-org"
                  required
                  value={customOrg}
                  onChange={e => setCustomOrg(e.target.value)}
                  placeholder="Manipal Hospital, Whitefield"
                  className="field font-sans"
                />
              </div>
            )}

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="setup-access-code" className="field-label mb-0">
                  Staff access code {codeRequired && <span className="text-vermilion">*</span>}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setHospitalOrg('Apollo Hospitals');
                    setAccessCode('CARECLAIM-HOSPITAL-2026');
                    toast.info('Filled sample access code');
                  }}
                  className="text-xs font-mono text-pine hover:underline cursor-pointer"
                >
                  Use sample code
                </button>
              </div>
              <input
                id="setup-access-code"
                required={codeRequired}
                type="text"
                autoComplete="off"
                value={accessCode}
                onChange={e => setAccessCode(e.target.value)}
                placeholder="CARECLAIM-HOSPITAL-2026"
                className="field font-mono"
              />
            </div>
          </div>
        )}

        {role === 'PATIENT' && (
          <div className="space-y-4 pt-4 border-t border-rule">
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span>Link your seeded policy</span>
              <div className="flex items-center gap-3 font-mono">
                <button
                  type="button"
                  onClick={() => {
                    setPolicyNumber('STAR-402-GOLD');
                    setPatientId('PAT-1001');
                  }}
                  className="text-pine hover:underline cursor-pointer"
                >
                  STAR-402-GOLD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPolicyNumber('HDFC-118-SILVER');
                    setPatientId('PAT-1002');
                  }}
                  className="text-pine hover:underline cursor-pointer"
                >
                  HDFC-118-SILVER
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="setup-policy-number" className="field-label">Policy number</label>
                <input id="setup-policy-number" required value={policyNumber} onChange={e => setPolicyNumber(e.target.value)} placeholder="STAR-402-GOLD" className="field font-mono" />
              </div>
              <div>
                <label htmlFor="setup-patient-id" className="field-label">Patient ID</label>
                <input id="setup-patient-id" required value={patientId} onChange={e => setPatientId(e.target.value)} placeholder="PAT-1001" className="field font-mono" />
              </div>
            </div>
            <p className="text-xs text-ink-soft">
              Both appear on your insurance card. Your login email binds to this policy to prevent unauthorized access.
            </p>
          </div>
        )}

        {formError && <p role="alert" className="form-error">{formError}</p>}

        <div className="flex items-center justify-between pt-4 border-t border-rule">
          <button type="button" onClick={() => supabase.auth.signOut().then(() => navigate('/login', { replace: true }))} className="text-sm text-ink-soft hover:underline cursor-pointer">
            Sign out
          </button>
          <button type="submit" disabled={!role || submitting} className="btn btn-primary">
            {submitting ? 'Saving…' : 'Complete setup'}
          </button>
        </div>
      </form>
    </div>
  );
}
