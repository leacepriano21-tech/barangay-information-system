'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CERTIFICATE_TYPES } from '@/lib/constants';
import { validateCertificate } from '@/lib/validation';

const COMMON_PURPOSES = [
  'Employment requirement',
  'School enrollment',
  'Scholarship application',
  'Bank account opening',
  'Business permit application',
  'Postal ID application',
];

/** Issues a certificate through the API, then opens its printable page. */
export default function CertificateForm({ residents, initialResidentId, initialType }) {
  const router = useRouter();
  const [values, setValues] = useState({
    residentId: residents.some((resident) => resident.id === initialResidentId) ? initialResidentId : '',
    type: Object.hasOwn(CERTIFICATE_TYPES, initialType) ? initialType : 'clearance',
    purpose: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const check = validateCertificate(values, { residentIds: residents.map((resident) => resident.id) });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/certificates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrors(data.errors ?? {});
        setFormError(data.error ?? 'The certificate could not be issued. Please try again.');
        setSubmitting(false);
        return;
      }
      router.push(`/certificates/${data.certificate.id}`);
      router.refresh();
    } catch {
      setFormError('Could not reach the server. Check your connection and try again.');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="alert alert-error form-alert" role="alert">
          {formError}
        </p>
      )}

      <div className="form-grid form-grid-wide">
        <div className="field">
          <label htmlFor="residentId">
            Resident <span className="required" aria-hidden="true">*</span>
          </label>
          <select
            id="residentId"
            name="residentId"
            className="input"
            value={values.residentId}
            onChange={handleChange}
            required
            aria-invalid={errors.residentId ? true : undefined}
            aria-describedby={errors.residentId ? 'residentId-error' : undefined}
          >
            <option value="">Select a resident…</option>
            {residents.map((resident) => (
              <option key={resident.id} value={resident.id}>
                {resident.label}
              </option>
            ))}
          </select>
          {errors.residentId && (
            <span id="residentId-error" className="field-error">
              {errors.residentId}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="purpose">
            Purpose <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            id="purpose"
            name="purpose"
            className="input"
            list="purpose-suggestions"
            value={values.purpose}
            onChange={handleChange}
            placeholder="e.g. Employment requirement"
            maxLength={120}
            required
            aria-invalid={errors.purpose ? true : undefined}
            aria-describedby={errors.purpose ? 'purpose-error' : undefined}
          />
          <datalist id="purpose-suggestions">
            {COMMON_PURPOSES.map((purpose) => (
              <option key={purpose} value={purpose} />
            ))}
          </datalist>
          {errors.purpose && (
            <span id="purpose-error" className="field-error">
              {errors.purpose}
            </span>
          )}
        </div>
      </div>

      <fieldset className="form-section section">
        <legend>Certificate type</legend>
        <div className="checkbox-group">
          {Object.entries(CERTIFICATE_TYPES).map(([type, { label }]) => (
            <label key={type} className="checkbox">
              <input
                type="radio"
                name="type"
                value={type}
                checked={values.type === type}
                onChange={handleChange}
              />
              {label}
            </label>
          ))}
        </div>
        {errors.type && <span className="field-error">{errors.type}</span>}
      </fieldset>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Issuing…' : 'Issue and preview'}
        </button>
      </div>
    </form>
  );
}
