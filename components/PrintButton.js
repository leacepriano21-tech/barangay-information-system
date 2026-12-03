'use client';

import { PrintIcon } from './Icons';

export default function PrintButton() {
  return (
    <button type="button" className="btn btn-primary" onClick={() => window.print()}>
      <PrintIcon />
      Print
    </button>
  );
}
