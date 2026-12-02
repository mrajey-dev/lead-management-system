import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown, Check } from 'lucide-react';

// Country Phone Number length specifications
export const COUNTRY_PHONE_SPECS = {
  IN: { min: 10, max: 10, placeholder: '98200 00000', label: '10 digits' },
  US: { min: 10, max: 10, placeholder: '202 555 0123', label: '10 digits' },
  CA: { min: 10, max: 10, placeholder: '416 555 0123', label: '10 digits' },
  GB: { min: 10, max: 10, placeholder: '7911 123456', label: '10 digits' },
  AE: { min: 9, max: 9, placeholder: '50 123 4567', label: '9 digits' },
  SA: { min: 9, max: 9, placeholder: '50 123 4567', label: '9 digits' },
  QA: { min: 8, max: 8, placeholder: '3312 3456', label: '8 digits' },
  OM: { min: 8, max: 8, placeholder: '9123 4567', label: '8 digits' },
  KW: { min: 8, max: 8, placeholder: '9123 4567', label: '8 digits' },
  BH: { min: 8, max: 8, placeholder: '3612 3456', label: '8 digits' },
  SG: { min: 8, max: 8, placeholder: '8123 4567', label: '8 digits' },
  AU: { min: 9, max: 9, placeholder: '412 345 678', label: '9 digits' },
  DE: { min: 10, max: 11, placeholder: '151 12345678', label: '10-11 digits' },
  FR: { min: 9, max: 9, placeholder: '6 12 34 56 78', label: '9 digits' },
  IT: { min: 10, max: 10, placeholder: '320 123 4567', label: '10 digits' },
  ES: { min: 9, max: 9, placeholder: '612 34 56 78', label: '9 digits' },
  NL: { min: 9, max: 9, placeholder: '6 12345678', label: '9 digits' },
  CH: { min: 9, max: 9, placeholder: '79 123 45 67', label: '9 digits' },
  SE: { min: 9, max: 9, placeholder: '70 123 45 67', label: '9 digits' },
  PL: { min: 9, max: 9, placeholder: '512 345 678', label: '9 digits' },
  RU: { min: 10, max: 10, placeholder: '912 345 67 89', label: '10 digits' },
  TR: { min: 10, max: 10, placeholder: '532 123 45 67', label: '10 digits' },
  JP: { min: 10, max: 10, placeholder: '90 1234 5678', label: '10 digits' },
  CN: { min: 11, max: 11, placeholder: '138 0000 0000', label: '11 digits' },
  KR: { min: 9, max: 10, placeholder: '10 1234 5678', label: '9-10 digits' },
  MY: { min: 9, max: 10, placeholder: '12 345 6789', label: '9-10 digits' },
  ID: { min: 10, max: 12, placeholder: '812 3456 7890', label: '10-12 digits' },
  TH: { min: 9, max: 9, placeholder: '81 234 5678', label: '9 digits' },
  VN: { min: 9, max: 10, placeholder: '91 234 5678', label: '9-10 digits' },
  NP: { min: 10, max: 10, placeholder: '984 1234567', label: '10 digits' },
  BD: { min: 10, max: 10, placeholder: '1712 345678', label: '10 digits' },
  LK: { min: 9, max: 9, placeholder: '71 234 5678', label: '9 digits' },
  ZA: { min: 9, max: 9, placeholder: '82 123 4567', label: '9 digits' },
  EG: { min: 10, max: 10, placeholder: '10 1234 5678', label: '10 digits' },
  NG: { min: 10, max: 10, placeholder: '802 123 4567', label: '10 digits' },
  KE: { min: 9, max: 9, placeholder: '712 345678', label: '9 digits' },
  BR: { min: 10, max: 11, placeholder: '11 91234 5678', label: '10-11 digits' },
  MX: { min: 10, max: 10, placeholder: '55 1234 5678', label: '10 digits' }
};

export const DEFAULT_SPEC = { min: 7, max: 13, placeholder: 'Phone number', label: '7-13 digits' };

export const getCountryPhoneSpec = (countryCode, dialCode) => {
  if (countryCode && COUNTRY_PHONE_SPECS[countryCode.toUpperCase()]) {
    return COUNTRY_PHONE_SPECS[countryCode.toUpperCase()];
  }
  if (dialCode === '+91') return COUNTRY_PHONE_SPECS.IN;
  if (dialCode === '+1') return COUNTRY_PHONE_SPECS.US;
  if (dialCode === '+44') return COUNTRY_PHONE_SPECS.GB;
  if (dialCode === '+971') return COUNTRY_PHONE_SPECS.AE;
  if (dialCode === '+966') return COUNTRY_PHONE_SPECS.SA;
  if (dialCode === '+61') return COUNTRY_PHONE_SPECS.AU;
  if (dialCode === '+65') return COUNTRY_PHONE_SPECS.SG;
  if (dialCode === '+974') return COUNTRY_PHONE_SPECS.QA;
  if (dialCode === '+968') return COUNTRY_PHONE_SPECS.OM;
  if (dialCode === '+965') return COUNTRY_PHONE_SPECS.KW;
  if (dialCode === '+973') return COUNTRY_PHONE_SPECS.BH;
  if (dialCode === '+86') return COUNTRY_PHONE_SPECS.CN;
  if (dialCode === '+81') return COUNTRY_PHONE_SPECS.JP;
  if (dialCode === '+977') return COUNTRY_PHONE_SPECS.NP;
  if (dialCode === '+880') return COUNTRY_PHONE_SPECS.BD;
  if (dialCode === '+94') return COUNTRY_PHONE_SPECS.LK;
  return DEFAULT_SPEC;
};

// Global Phone Validation Utility for use across forms
export function validatePhoneNumber(fullNumber) {
  if (!fullNumber || !fullNumber.trim() || fullNumber.trim() === '-' || fullNumber.trim() === 'N/A') {
    return { isValid: true, message: '' };
  }
  const trimmed = fullNumber.trim();
  let dialCode = '+91';
  let nationalNumber = trimmed;

  if (trimmed.startsWith('+')) {
    const parts = trimmed.split(/\s+/);
    dialCode = parts[0];
    nationalNumber = parts.slice(1).join('');
  }

  const digits = nationalNumber.replace(/\D/g, '');
  const spec = getCountryPhoneSpec(null, dialCode);

  if (spec.min === spec.max) {
    if (digits.length !== spec.max) {
      return {
        isValid: false,
        message: dialCode === '+91'
          ? `India mobile number must be exactly 10 digits (currently ${digits.length}/10).`
          : `Phone number for ${dialCode} must be exactly ${spec.max} digits (currently ${digits.length}/${spec.max}).`
      };
    }
  } else {
    if (digits.length < spec.min || digits.length > spec.max) {
      return {
        isValid: false,
        message: `Phone number for ${dialCode} must be between ${spec.min} and ${spec.max} digits (currently ${digits.length}).`
      };
    }
  }

  return { isValid: true, message: '' };
}

// Built-in country dataset (defaults to India IN +91)
const DEFAULT_COUNTRIES = [
  { name: 'India', code: 'IN', dial_code: '+91', flag: '🇮🇳' },
  { name: 'United States', code: 'US', dial_code: '+1', flag: '🇺🇸' },
  { name: 'United Kingdom', code: 'GB', dial_code: '+44', flag: '🇬🇧' },
  { name: 'United Arab Emirates', code: 'AE', dial_code: '+971', flag: '🇦🇪' },
  { name: 'Saudi Arabia', code: 'SA', dial_code: '+966', flag: '🇸🇦' },
  { name: 'Germany', code: 'DE', dial_code: '+49', flag: '🇩🇪' },
  { name: 'France', code: 'FR', dial_code: '+33', flag: '🇫🇷' },
  { name: 'Canada', code: 'CA', dial_code: '+1', flag: '🇨🇦' },
  { name: 'Australia', code: 'AU', dial_code: '+61', flag: '🇦🇺' },
  { name: 'Singapore', code: 'SG', dial_code: '+65', flag: '🇸🇬' },
  { name: 'Qatar', code: 'QA', dial_code: '+974', flag: '🇶🇦' },
  { name: 'Oman', code: 'OM', dial_code: '+968', flag: '🇴🇲' },
  { name: 'Kuwait', code: 'KW', dial_code: '+965', flag: '🇰🇼' },
  { name: 'Bahrain', code: 'BH', dial_code: '+973', flag: '🇧🇭' },
  { name: 'Japan', code: 'JP', dial_code: '+81', flag: '🇯🇵' },
  { name: 'China', code: 'CN', dial_code: '+86', flag: '🇨🇳' },
  { name: 'South Korea', code: 'KR', dial_code: '+82', flag: '🇰🇷' },
  { name: 'Malaysia', code: 'MY', dial_code: '+60', flag: '🇲🇾' },
  { name: 'Indonesia', code: 'ID', dial_code: '+62', flag: '🇮🇩' },
  { name: 'Thailand', code: 'TH', dial_code: '+66', flag: '🇹🇭' },
  { name: 'Vietnam', code: 'VN', dial_code: '+84', flag: '🇻🇳' },
  { name: 'Netherlands', code: 'NL', dial_code: '+31', flag: '🇳🇱' },
  { name: 'Italy', code: 'IT', dial_code: '+39', flag: '🇮🇹' },
  { name: 'Spain', code: 'ES', dial_code: '+34', flag: '🇪🇸' },
  { name: 'Switzerland', code: 'CH', dial_code: '+41', flag: '🇨🇭' },
  { name: 'Sweden', code: 'SE', dial_code: '+46', flag: '🇸🇪' },
  { name: 'Poland', code: 'PL', dial_code: '+48', flag: '🇵🇱' },
  { name: 'Russia', code: 'RU', dial_code: '+7', flag: '🇷🇺' },
  { name: 'Turkey', code: 'TR', dial_code: '+90', flag: '🇹🇷' },
  { name: 'South Africa', code: 'ZA', dial_code: '+27', flag: '🇿🇦' },
  { name: 'Egypt', code: 'EG', dial_code: '+20', flag: '🇪🇬' },
  { name: 'Nigeria', code: 'NG', dial_code: '+234', flag: '🇳🇬' },
  { name: 'Kenya', code: 'KE', dial_code: '+254', flag: '🇰🇪' },
  { name: 'Brazil', code: 'BR', dial_code: '+55', flag: '🇧🇷' },
  { name: 'Mexico', code: 'MX', dial_code: '+52', flag: '🇲🇽' },
  { name: 'Bangladesh', code: 'BD', dial_code: '+880', flag: '🇧🇩' },
  { name: 'Sri Lanka', code: 'LK', dial_code: '+94', flag: '🇱🇰' },
  { name: 'Nepal', code: 'NP', dial_code: '+977', flag: '🇳🇵' }
];

export default function PhoneInputWithCountry({
  value = '',
  onChange,
  placeholder,
  required = false,
  disabled = false,
  name = 'phone',
  id = 'phone',
  style = {}
}) {
  const [countries, setCountries] = useState(DEFAULT_COUNTRIES);
  const [selectedDialCode, setSelectedDialCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [touched, setTouched] = useState(false);

  // Fetch full country codes list from RestCountries API (cached)
  useEffect(() => {
    let isMounted = true;
    const fetchCountryCodes = async () => {
      try {
        const cached = sessionStorage.getItem('shridatta_country_codes');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0 && isMounted) {
            setCountries(parsed);
            return;
          }
        }

        const res = await fetch('https://restcountries.com/v3.1/all?fields=name,cca2,idd,flag');
        if (!res.ok) return;
        const data = await res.json();
        
        const list = [];
        for (const item of data) {
          const root = item.idd?.root;
          const suffixes = item.idd?.suffixes || [];
          if (root) {
            const dial_code = suffixes.length === 1 ? `${root}${suffixes[0]}` : root;
            list.push({
              name: item.name?.common || item.cca2,
              code: item.cca2,
              dial_code,
              flag: item.flag || '🌐'
            });
          }
        }

        list.sort((a, b) => {
          if (a.code === 'IN') return -1;
          if (b.code === 'IN') return 1;
          return a.name.localeCompare(b.name);
        });

        if (list.length > 0 && isMounted) {
          setCountries(list);
          try {
            sessionStorage.setItem('shridatta_country_codes', JSON.stringify(list));
          } catch (e) {}
        }
      } catch (err) {
        // Fallback to built-in dataset
      }
    };

    fetchCountryCodes();
    return () => { isMounted = false; };
  }, []);

  // Determine active country & spec
  const currentCountry = countries.find(c => c.dial_code === selectedDialCode) || countries[0];
  const currentSpec = getCountryPhoneSpec(currentCountry?.code, selectedDialCode);

  // Format national number: for India, 5+5 digits (98200 00000)
  const formatForCountry = (rawDigits, countryCode) => {
    if (!rawDigits) return '';
    if (countryCode === 'IN') {
      if (rawDigits.length > 5) {
        return `${rawDigits.slice(0, 5)} ${rawDigits.slice(5, 10)}`;
      }
      return rawDigits;
    }
    return rawDigits;
  };

  // Parse incoming value prop
  useEffect(() => {
    if (!value) {
      setPhoneNumber('');
      return;
    }

    const trimmed = String(value).trim();
    if (trimmed.startsWith('+')) {
      let matchedCountry = null;
      for (const c of countries) {
        if (trimmed.startsWith(c.dial_code)) {
          if (!matchedCountry || c.dial_code.length > matchedCountry.dial_code.length) {
            matchedCountry = c;
          }
        }
      }
      if (matchedCountry) {
        setSelectedDialCode(matchedCountry.dial_code);
        const spec = getCountryPhoneSpec(matchedCountry.code, matchedCountry.dial_code);
        const rawDigits = trimmed.slice(matchedCountry.dial_code.length).replace(/\D/g, '').slice(0, spec.max);
        setPhoneNumber(formatForCountry(rawDigits, matchedCountry.code));
        return;
      }
    }

    const rawDigits = trimmed.replace(/\D/g, '').slice(0, currentSpec.max);
    setPhoneNumber(formatForCountry(rawDigits, currentCountry?.code));
  }, [value, countries]);

  // Emit changes to parent
  const emitChange = (cleanDigits, dialCode) => {
    const fullNumber = cleanDigits ? `${dialCode} ${formatForCountry(cleanDigits, currentCountry?.code)}` : '';
    const spec = getCountryPhoneSpec(currentCountry?.code, dialCode);
    const isValidNumber = cleanDigits.length >= spec.min && cleanDigits.length <= spec.max;

    if (onChange) {
      const evt = {
        target: {
          name,
          value: fullNumber,
          isValid: isValidNumber,
          digits: cleanDigits,
          countryCode: currentCountry?.code,
          dialCode
        }
      };
      // Allows both (e) => setForm(e.target.value) and (fullNumber) => setForm(fullNumber)
      evt.valueOf = () => fullNumber;
      evt.toString = () => fullNumber;
      onChange(evt, fullNumber);
    }
  };

  // Handle phone typing with strict max digit enforcement
  const handlePhoneChange = (e) => {
    const inputVal = e.target.value;
    const pureDigits = inputVal.replace(/\D/g, '');
    
    // STRICT LENGTH ENFORCEMENT: Only allow up to currentSpec.max digits
    const truncatedDigits = pureDigits.slice(0, currentSpec.max);
    const formatted = formatForCountry(truncatedDigits, currentCountry?.code);

    setPhoneNumber(formatted);
    emitChange(truncatedDigits, selectedDialCode);
  };

  // Country selection
  const handleSelectCountry = (country) => {
    setSelectedDialCode(country.dial_code);
    setIsDropdownOpen(false);
    setSearchQuery('');

    const newSpec = getCountryPhoneSpec(country.code, country.dial_code);
    const existingDigits = phoneNumber.replace(/\D/g, '').slice(0, newSpec.max);
    const formatted = formatForCountry(existingDigits, country.code);

    setPhoneNumber(formatted);
    emitChange(existingDigits, country.dial_code);
  };

  const pureDigits = phoneNumber.replace(/\D/g, '');
  const isValidNumber = !phoneNumber || (pureDigits.length >= currentSpec.min && pureDigits.length <= currentSpec.max);

  const filteredCountries = useMemo(() => {
    if (!searchQuery.trim()) return countries;
    const q = searchQuery.toLowerCase();
    return countries.filter(c => 
      c.name.toLowerCase().includes(q) || 
      c.dial_code.includes(q) || 
      c.code.toLowerCase().includes(q)
    );
  }, [countries, searchQuery]);

  return (
    <div style={{ position: 'relative', width: '100%', ...style }}>
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center',
          border: touched && !isValidNumber ? '1.5px solid #ef4444' : '1.5px solid #cbd5e1',
          borderRadius: '10px',
          backgroundColor: disabled ? '#f1f5f9' : '#ffffff',
          overflow: 'hidden',
          transition: 'all 0.2s ease',
          boxShadow: touched && !isValidNumber ? '0 0 0 3px rgba(239, 68, 68, 0.15)' : 'none'
        }}
      >
        {/* Country Code Picker Dropdown Button: shows "IN +91 v" */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.72rem 0.85rem',
            backgroundColor: '#f8fafc',
            border: 'none',
            borderRight: '1px solid #cbd5e1',
            cursor: disabled ? 'not-allowed' : 'pointer',
            fontSize: '0.9rem',
            flexShrink: 0,
            outline: 'none',
            transition: 'background 0.2s',
            userSelect: 'none'
          }}
          title={`${currentCountry?.name} (${selectedDialCode})`}
        >
          <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a', letterSpacing: '0.5px' }}>
            {currentCountry?.code || 'IN'}
          </span>
          <span style={{ fontSize: '0.88rem', color: '#334155', fontWeight: 600 }}>
            {selectedDialCode}
          </span>
          <ChevronDown size={14} color="#64748b" />
        </button>

        {/* Local Number Input */}
        <div style={{ display: 'flex', alignItems: 'center', flex: 1, position: 'relative' }}>
          <input
            type="tel"
            id={id}
            name={name}
            value={phoneNumber}
            onChange={handlePhoneChange}
            onBlur={() => setTouched(true)}
            placeholder={placeholder || currentSpec.placeholder}
            required={required}
            disabled={disabled}
            maxLength={currentSpec.max + 3}
            style={{
              width: '100%',
              padding: '0.75rem 0.85rem',
              border: 'none',
              outline: 'none',
              fontSize: '0.94rem',
              color: '#0f172a',
              background: 'transparent'
            }}
          />
        </div>
      </div>

      {/* Live Helper & Length Indicator */}
      {phoneNumber ? (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.76rem',
          marginTop: '0.35rem',
          padding: '0 0.25rem'
        }}>
          <span style={{
            color: isValidNumber ? '#16a34a' : (touched ? '#dc2626' : '#64748b'),
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem'
          }}>
            {isValidNumber ? (
              <>
                <Check size={13} color="#16a34a" /> 
                {currentCountry?.code === 'IN' ? 'Valid 10-digit India mobile number' : `Valid ${currentSpec.label} number`}
              </>
            ) : (
              currentCountry?.code === 'IN' 
                ? `India mobile requires exactly 10 digits (${pureDigits.length}/10 entered)` 
                : `${currentCountry?.name} requires ${currentSpec.label} (${pureDigits.length}/${currentSpec.max})`
            )}
          </span>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            color: isValidNumber ? '#16a34a' : '#94a3b8',
            background: isValidNumber ? '#dcfce7' : '#f1f5f9',
            padding: '0.1rem 0.45rem',
            borderRadius: '999px'
          }}>
            {pureDigits.length}/{currentSpec.max}
          </span>
        </div>
      ) : null}

      {/* Country Selection Dropdown Modal */}
      {isDropdownOpen && (
        <>
          <div 
            onClick={() => setIsDropdownOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 99998 }}
          />
          <div style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            width: '320px',
            maxHeight: '280px',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.08)',
            border: '1px solid #e2e8f0',
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Search Country Input */}
            <div style={{ padding: '0.65rem 0.75rem', borderBottom: '1px solid #f1f5f9', background: '#f8fafc' }}>
              <input
                type="text"
                autoFocus
                placeholder="Search country or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.45rem 0.65rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.84rem',
                  outline: 'none'
                }}
              />
            </div>

            {/* List */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '0.25rem 0' }}>
              {filteredCountries.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No countries found
                </div>
              ) : (
                filteredCountries.map((c) => {
                  const isSelected = c.dial_code === selectedDialCode && c.code === currentCountry?.code;
                  return (
                    <div
                      key={`${c.code}-${c.dial_code}`}
                      onClick={() => handleSelectCountry(c)}
                      style={{
                        padding: '0.55rem 0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        fontSize: '0.86rem',
                        backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isSelected ? '#eff6ff' : '#f8fafc'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = isSelected ? '#eff6ff' : 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <span style={{ fontSize: '1.1rem' }}>{c.flag}</span>
                        <span style={{ color: '#1e293b', fontWeight: isSelected ? 700 : 500 }}>{c.name}</span>
                        <span style={{ color: '#94a3b8', fontSize: '0.78rem' }}>({c.code})</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ color: '#64748b', fontWeight: 600, fontSize: '0.82rem' }}>{c.dial_code}</span>
                        {isSelected && <Check size={14} color="#2563eb" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
