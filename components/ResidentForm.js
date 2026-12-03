'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { calculateAge, todayISO } from '@/lib/age';
import { CIVIL_STATUSES, NEW_HOUSEHOLD, PUROKS, SEXES, SUFFIXES } from '@/lib/constants';
import { validateResident } from '@/lib/validation';

// Field order matches the order on screen, so the first error found is the first one shown.
const EMPTY_RESIDENT = {
  firstName: '',
  middleName: '',
  lastName: '',
  suffix: '',
  sex: '',
  birthdate: '',
  civilStatus: '',
  occupation: '',
  contactNumber: '',
  householdId: '',
  isHead: false,
  purok: '',
  address: '',
  dateRegistered: '',
  registeredVoter: false,
  pwd: false,
  fourPs: false,
};

function Field({ id, label, required, error, hint, wide, children }) {
  return (
    <div className={wide ? 'field field-wide' : 'field'}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <span id={`${id}-hint`} className="hint" aria-live="polite">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="field-error">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * Add / edit form for a resident. Validates with the same rules as the API for instant feedback,
 * then shows any errors the API returns.
 */
export default function ResidentForm({ residentId, initialValues, households, cancelHref }) {
  const router = useRouter();
  const isEdit = Boolean(residentId);
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      Object.entries(EMPTY_RESIDENT).map(([key, empty]) => [key, initialValues[key] ?? empty]),
    ),
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const today = todayISO();
  const age = calculateAge(values.birthdate, today);
  const selectedHousehold = households.find((household) => household.id === values.householdId);
  const otherHeadName =
    selectedHousehold?.headId && selectedHousehold.headId !== residentId
      ? selectedHousehold.headName
      : null;

  function clearError(name) {
    setErrors((previous) => {
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
  }

  function handleChange(event) {
    const { name, type, checked, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    clearError(name);
  }

  function handleHouseholdChange(event) {
    const householdId = event.target.value;
    const household = households.find((option) => option.id === householdId);
    setValues((previous) => ({
      ...previous,
      householdId,
      isHead: householdId === NEW_HOUSEHOLD || (isEdit && household?.headId === residentId),
      // Household members share an address, so fill it in if it is still empty.
      purok: previous.purok || household?.purok || '',
      address: previous.address || household?.address || '',
    }));
    clearError('householdId');
  }

  function showErrors(found) {
    setErrors(found);
    const firstField = Object.keys(EMPTY_RESIDENT).find((field) => found[field]);
    if (firstField) document.getElementById(firstField)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const check = validateResident(values, {
      householdIds: households.map((household) => household.id),
      today,
    });
    if (!check.valid) {
      showErrors(check.errors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(isEdit ? `/api/residents/${residentId}` : '/api/residents', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormError(data.error ?? 'The resident could not be saved. Please try again.');
        if (data.errors) showErrors(data.errors);
        setSubmitting(false);
        return;
      }
      router.push(`/residents/${data.resident.id}`);
      router.refresh();
    } catch {
      setFormError('Could not reach the server. Check your connection and try again.');
      setSubmitting(false);
    }
  }

  // Common props for text inputs and selects.
  const control = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange: handleChange,
    className: 'input',
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="alert alert-error form-alert" role="alert">
          {formError}
        </p>
      )}

      <fieldset className="form-section">
        <legend>Name</legend>
        <div className="form-grid">
          <Field id="firstName" label="First name" required error={errors.firstName}>
            <input {...control('firstName')} autoComplete="off" required />
          </Field>
          <Field id="middleName" label="Middle name" error={errors.middleName}>
            <input {...control('middleName')} autoComplete="off" />
          </Field>
          <Field id="lastName" label="Last name" required error={errors.lastName}>
            <input {...control('lastName')} autoComplete="off" required />
          </Field>
          <Field id="suffix" label="Suffix" error={errors.suffix}>
            <select {...control('suffix')}>
              <option value="">None</option>
              {SUFFIXES.map((suffix) => (
                <option key={suffix}>{suffix}</option>
              ))}
            </select>
          </Field>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend>Personal details</legend>
        <div className="form-grid">
          <Field id="sex" label="Sex" required error={errors.sex}>
            <select {...control('sex')} required>
              <option value="">Select…</option>
              {SEXES.map((sex) => (
                <option key={sex}>{sex}</option>
              ))}
            </select>
          </Field>
          <Field
            id="birthdate"
            label="Birthdate"
            required
            error={errors.birthdate}
            hint={age !== null ? `Age: ${age} year${age === 1 ? '' : 's'} old` : 'Age is calculated automatically.'}
          >
            <input
              {...control('birthdate')}
              type="date"
              max={today}
              required
              aria-describedby={errors.birthdate ? 'birthdate-error' : 'birthdate-hint'}
            />
          </Field>
          <Field id="civilStatus" label="Civil status" required error={errors.civilStatus}>
            <select {...control('civilStatus')} required>
              <option value="">Select…</option>
              {CIVIL_STATUSES.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </Field>
          <Field id="occupation" label="Occupation" error={errors.occupation}>
            <input {...control('occupation')} autoComplete="off" />
          </Field>
          <Field id="contactNumber" label="Contact number" error={errors.contactNumber}>
            <input
              {...control('contactNumber')}
              type="tel"
              inputMode="tel"
              placeholder="09XX-XXX-XXXX"
              autoComplete="off"
            />
          </Field>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend>Residence</legend>
        <div className="form-grid">
          <Field id="householdId" label="Household" required error={errors.householdId}>
            <select {...control('householdId')} onChange={handleHouseholdChange} required>
              <option value="">Select…</option>
              {households.map((household) => (
                <option key={household.id} value={household.id}>
                  {household.id} — {household.headName ?? 'no head assigned'} ({household.purok})
                </option>
              ))}
              <option value={NEW_HOUSEHOLD}>+ Start a new household</option>
            </select>
          </Field>
          <div className="field">
            <span className="label">Household role</span>
            {values.householdId === NEW_HOUSEHOLD ? (
              <span className="hint">This resident will be the head of the new household.</span>
            ) : (
              <>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    id="isHead"
                    name="isHead"
                    checked={values.isHead}
                    onChange={handleChange}
                    disabled={!values.householdId}
                  />
                  Head of household
                </label>
                {values.isHead && otherHeadName && (
                  <span className="hint">Replaces {otherHeadName} as head.</span>
                )}
              </>
            )}
          </div>
          <Field id="purok" label="Purok" required error={errors.purok}>
            <select {...control('purok')} required>
              <option value="">Select…</option>
              {PUROKS.map((purok) => (
                <option key={purok}>{purok}</option>
              ))}
            </select>
          </Field>
          <Field id="address" label="House no. and street" required error={errors.address}>
            <input {...control('address')} placeholder="e.g. 12 Rizal St." required />
          </Field>
          <Field id="dateRegistered" label="Date registered" required error={errors.dateRegistered}>
            <input {...control('dateRegistered')} type="date" max={today} required />
          </Field>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend>Status and programs</legend>
        <div className="checkbox-group">
          <label className="checkbox">
            <input
              type="checkbox"
              id="registeredVoter"
              name="registeredVoter"
              checked={values.registeredVoter}
              onChange={handleChange}
            />
            Registered voter
          </label>
          <label className="checkbox">
            <input type="checkbox" id="pwd" name="pwd" checked={values.pwd} onChange={handleChange} />
            Person with disability (PWD)
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              id="fourPs"
              name="fourPs"
              checked={values.fourPs}
              onChange={handleChange}
            />
            4Ps member
          </label>
        </div>
      </fieldset>

      <div className="form-actions">
        <Link href={cancelHref} className="btn btn-secondary">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add resident'}
        </button>
      </div>
    </form>
  );
}
