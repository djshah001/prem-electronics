import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Building2, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';
import type { BusinessAddress, BusinessProfile } from '../../types';
import { normalizeGstin, validateGstin } from '../../lib/gstin';
import { usePincodeLookup } from '../../hooks/usePincodeLookup';
import { toast } from 'sonner';

const CONSTITUTION_OPTIONS = [
  'Proprietorship',
  'Partnership',
  'Limited Liability Partnership (LLP)',
  'Private Limited Company',
  'Public Limited Company',
  'Hindu Undivided Family (HUF)',
  'One Person Company (OPC)',
  'Trust',
  'Society / Club / AOP',
  'Government Department / Local Authority',
  'Other',
];

const blankAddress: BusinessAddress = {
  building: '',
  street: '',
  locality: '',
  city: '',
  district: '',
  state: '',
  stateCode: '',
  pincode: '',
  country: 'India',
  source: 'customer',
};

export function BusinessProfileForm({
  initialGstin = '',
  onSaved,
}: {
  initialGstin?: string;
  onSaved?: (profile: BusinessProfile) => void;
}) {
  const qc = useQueryClient();
  const [gstinInput, setGstinInput] = useState(initialGstin);
  const [gstinTouched, setGstinTouched] = useState(Boolean(initialGstin));
  const [legalName, setLegalName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [constitution, setConstitution] = useState('');
  const [nickname, setNickname] = useState('');
  const [address, setAddress] = useState<BusinessAddress>(blankAddress);
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const normalizedGstin = normalizeGstin(gstinInput);
  const validation = useMemo(() => validateGstin(gstinInput), [gstinInput]);
  const lastPopulatedGstin = useRef<string>('');

  // Auto-populate State and State Code when GSTIN passes offline validation (editable afterwards)
  useEffect(() => {
    if (validation.valid && validation.stateCode && validation.stateName) {
      if (lastPopulatedGstin.current !== validation.normalizedGstin) {
        lastPopulatedGstin.current = validation.normalizedGstin;
        setAddress((prev) => ({
          ...prev,
          state: validation.stateName!,
          stateCode: validation.stateCode!,
          country: 'India',
        }));
      }
    } else if (!normalizedGstin) {
      lastPopulatedGstin.current = '';
    }
  }, [validation, normalizedGstin]);

  // Auto-populate City, District, State & State Code whenever a 6-digit Indian PIN code is entered
  const { loading: pinLoading, error: pinError, resolvedPin } = usePincodeLookup(address.pincode ?? '', {
    enabled: true,
    onResolved: (loc) => {
      setAddress((prev) => ({
        ...prev,
        city: loc.city || prev.city,
        district: loc.district || prev.district,
        state: loc.state || prev.state,
        stateCode: loc.stateCode || prev.stateCode,
      }));
    },
  });

  const save = useMutation({
    mutationFn: () =>
      api.post<BusinessProfile>('/businesses', {
        gstin: validation.normalizedGstin,
        legalName: legalName.trim(),
        tradeName: tradeName.trim(),
        taxpayerType: constitution.trim(),
        nickname: nickname.trim() || undefined,
        registeredAddress: {
          ...address,
          building: address.building?.trim() || '',
          street: address.street?.trim() || '',
          locality: address.locality?.trim() || '',
          city: address.city.trim(),
          district: address.district?.trim() || '',
          state: address.state.trim(),
          stateCode: address.stateCode.trim(),
          pincode: address.pincode.trim(),
          country: 'India',
          source: 'customer',
        },
        contactPerson: contactPerson.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        isDefault,
      }),
    onSuccess: (response) => {
      toast.success('Business details saved.');
      qc.invalidateQueries({ queryKey: ['businesses'] });
      onSaved?.(response.data);
      setGstinInput('');
      setGstinTouched(false);
      setLegalName('');
      setTradeName('');
      setConstitution('');
      setNickname('');
      setAddress(blankAddress);
      setContactPerson('');
      setContactPhone('');
      setContactEmail('');
      setIsDefault(false);
      lastPopulatedGstin.current = '';
    },
    onError: (error: { message?: string }) => toast.error(error.message ?? 'Could not save business details.'),
  });

  const setAddrField = (key: keyof BusinessAddress, value: string) =>
    setAddress((current) => ({
      ...current,
      [key]: key === 'pincode' ? value.replace(/\D/g, '').slice(0, 6) : value,
      source: 'customer',
    }));

  const showGstinError =
    !validation.valid &&
    Boolean(normalizedGstin) &&
    (gstinTouched || normalizedGstin.length >= 15);

  const isAddressComplete =
    Boolean(address.building?.trim()) &&
    Boolean(address.street?.trim()) &&
    Boolean(address.locality?.trim()) &&
    Boolean(address.city.trim()) &&
    Boolean(address.district?.trim()) &&
    Boolean(address.state.trim()) &&
    /^\d{2}$/.test(address.stateCode.trim()) &&
    /^\d{6}$/.test(address.pincode.trim());

  const canSubmit =
    validation.valid &&
    legalName.trim().length >= 2 &&
    tradeName.trim().length >= 1 &&
    constitution.trim().length >= 2 &&
    isAddressComplete;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setGstinTouched(true);
        if (!validation.valid) {
          toast.error(validation.error ?? 'Please enter a valid 15-character GSTIN.');
          return;
        }
        if (!canSubmit) {
          toast.error('Please fill in all required business and address details.');
          return;
        }
        save.mutate();
      }}
      className="space-y-5"
    >
      {/* GSTIN Input & Offline Validation Status */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="gstin" className="block text-sm font-medium">
            GSTIN <span className="text-red-500">*</span>
          </label>
          <span className="text-xs font-mono text-muted-foreground">{normalizedGstin.length}/15</span>
        </div>
        <input
          id="gstin"
          value={gstinInput}
          onChange={(event) => {
            setGstinInput(event.target.value.replace(/\s+/g, '').toUpperCase());
          }}
          onBlur={() => setGstinTouched(true)}
          maxLength={20}
          placeholder="e.g. 24AAFPI9545M1ZB"
          aria-invalid={showGstinError}
          className="w-full px-3 py-2.5 rounded-xl bg-background border border-border font-mono uppercase focus:outline-none focus:ring-2 focus:ring-primary/40"
        />

        {showGstinError && validation.error && (
          <div className="mt-2 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{validation.error}</span>
          </div>
        )}

        {validation.valid && (
          <div className="mt-2 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
            <div className="space-y-0.5">
              <p className="font-semibold">GSTIN format is valid. Please enter your business details manually.</p>
              <p className="opacity-85">
                Detected State: <strong>{validation.stateName}</strong> (Code:{' '}
                <span className="font-mono font-semibold">{validation.stateCode}</span>). Mathematical format and checksum validation does not check official GSTN registration status.
              </p>
            </div>
          </div>
        )}

        {!normalizedGstin && (
          <p className="mt-1.5 text-xs text-muted-foreground flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            Enter your 15-character GSTIN to validate format offline and auto-populate state details.
          </p>
        )}
      </div>

      {/* Manual Business Details Section */}
      <div className="space-y-4 rounded-xl border border-border p-4 bg-background/60">
        <div>
          <h3 className="text-sm font-bold">Business &amp; Registration Details</h3>
          <p className="text-xs text-muted-foreground">
            Enter your official legal name, trade name, constitution, and registered business address for tax invoicing.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Legal Business Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="As shown on GST certificate"
              className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Trade Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              placeholder="Trading / brand name"
              className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Business Constitution <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={constitution}
              onChange={(e) => setConstitution(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
            >
              <option value="">Select business constitution</option>
              {CONSTITUTION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Business Nickname (optional)
            </label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Short label for checkout"
              className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
            />
          </div>
        </div>

        {/* Business Address Fields */}
        <div className="pt-2 border-t border-border/60">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
            Business Address <span className="text-red-500">*</span>
          </p>
          <p className="text-xs text-muted-foreground mb-2.5">
            Enter your 6-digit PIN code to auto-fill City, District, State, and State Code, then enter Building, Street, and Area/Locality.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center justify-between text-xs font-medium text-muted-foreground mb-1">
                <span>PIN Code <span className="text-red-500">*</span></span>
                {pinLoading && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-primary">
                    <Loader2 className="w-3 h-3 animate-spin" /> Looking up…
                  </span>
                )}
              </label>
              <input
                required
                inputMode="numeric"
                maxLength={6}
                value={address.pincode ?? ''}
                onChange={(e) => setAddrField('pincode', e.target.value)}
                placeholder="6-digit Indian PIN (e.g. 390001)"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
              {resolvedPin && !pinLoading && (
                <p className="mt-1 text-[11px] text-emerald-500">
                  Auto-filled: {resolvedPin.city}, {resolvedPin.district}, {resolvedPin.state}
                  {resolvedPin.stateCode ? ` (${resolvedPin.stateCode})` : ''}
                </p>
              )}
              {pinError && !pinLoading && (
                <p className="mt-1 text-[11px] text-amber-500">{pinError}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                City <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={address.city ?? ''}
                onChange={(e) => setAddrField('city', e.target.value)}
                placeholder="Auto-filled from PIN"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                District <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={address.district ?? ''}
                onChange={(e) => setAddrField('district', e.target.value)}
                placeholder="Auto-filled from PIN"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                State <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={address.state ?? ''}
                onChange={(e) => setAddrField('state', e.target.value)}
                placeholder="Auto-filled from GSTIN / PIN (editable)"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                State Code <span className="text-red-500">*</span>
              </label>
              <input
                required
                maxLength={2}
                value={address.stateCode ?? ''}
                onChange={(e) => setAddrField('stateCode', e.target.value.replace(/\D/g, '').slice(0, 2))}
                placeholder="2-digit GST state code"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Building / House Number <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={address.building ?? ''}
                onChange={(e) => setAddrField('building', e.target.value)}
                placeholder="Building, flat, unit or house no."
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Street <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={address.street ?? ''}
                onChange={(e) => setAddrField('street', e.target.value)}
                placeholder="Road or street name"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Area / Locality <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={address.locality ?? ''}
                onChange={(e) => setAddrField('locality', e.target.value)}
                placeholder="Area, neighbourhood, or industrial estate"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>
          </div>
        </div>

        {/* Optional Contact Details */}
        <div className="pt-2 border-t border-border/60 grid sm:grid-cols-3 gap-3">
          <input
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            placeholder="Contact person (optional)"
            className="px-3 py-2 rounded-lg bg-card border border-border text-sm"
          />
          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Contact phone (optional)"
            className="px-3 py-2 rounded-lg bg-card border border-border text-sm"
          />
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Contact email (optional)"
            className="px-3 py-2 rounded-lg bg-card border border-border text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
          />{' '}
          Use as my default business profile
        </label>

        <button
          type="submit"
          disabled={!canSubmit || save.isPending}
          className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-50 flex items-center gap-2"
        >
          <Building2 className="w-4 h-4" />
          {save.isPending ? 'Saving…' : 'Save business details'}
        </button>
      </div>
    </form>
  );
}
