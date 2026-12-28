// Dev builds only: the capture mode's panel (capture-mode.tsx), in the page's corner. Its class starts ta-x-, so the
// capture leaves it out (condense.ts), and it's styled inline, as our stylesheet isn't on the page with the script off
// (capture)
import { useState } from 'preact/hooks';

import type { CSSProperties } from 'preact';

export type CaptureFields = {
  name: string;
  note: string;
  keep: string;
  rows: string;
  keepHidden: string;
  keepQuery: string;
  keepAttributes: string;
  server: string;
};

export type CapturePanelProps = {
  // Captures the page with the fields, and says what happened
  onCapture: (fields: CaptureFields) => Promise<string>;
  // Starts recording answers to requests whose address contains the text (recorder.ts), and says so
  onRecord: (match: string) => Promise<string>;
  // Stops recording and saves what it heard under the name, and says what happened
  onSaveRecording: (name: string) => Promise<string>;
};

const fieldLabels: [keyof CaptureFields, string, string][] = [
  ['name', 'File name (no .html)', ''],
  ['note', "What it's for, and what was cut", ''],
  ['keep', 'Keep: one selector a line (all of the page if empty, signed out only)', '.game-review-holder'],
  ['rows', 'Rows: one a line, as selector = 0,2', 'ul.posts > li = 0,1'],
  ['keepHidden', 'Hidden inputs kept, by name (a long value becomes the name)', '__VIEWSTATE'],
  ['keepQuery', 'Query parameters kept, by name', ''],
  ['keepAttributes', 'Attributes kept as written, by name', 'onclick, style'],
  ['server', 'Server HTML from (an address on the site; empty for the page as shown)', '?sbonly=1']
];

// Open, it's wide enough for selectors; closed, the size of its button
const panelStyle = (open: boolean): CSSProperties => ({
  position: 'fixed',
  right: '1rem',
  bottom: '1rem',
  zIndex: 2147483647,
  width: open ? '32rem' : 'auto',
  padding: open ? '1rem' : '0.5rem',
  background: '#222',
  color: '#eee',
  font: '13px/1.4 sans-serif',
  borderRadius: '6px',
  boxShadow: '0 2px 12px rgba(0, 0, 0, 0.5)'
});

// In the panel's own text colour: the site's dark grey for a label can't be read on it
const labelStyle = { display: 'block', color: 'inherit' } satisfies CSSProperties;

const fieldStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  margin: '0.25rem 0 0.75rem',
  font: '12px monospace',
  color: '#111',
  background: '#fff'
};

export const CapturePanel = ({ onCapture, onRecord, onSaveRecording }: CapturePanelProps) => {
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<CaptureFields>({
    name: '',
    note: '',
    keep: '',
    rows: '',
    keepHidden: '',
    keepQuery: '',
    keepAttributes: '',
    server: ''
  });
  const [match, setMatch] = useState('');
  const [recordName, setRecordName] = useState('');
  const [said, setSaid] = useState<string>();

  if (!open) {
    return (
      <div class="ta-x-capture" style={panelStyle(false)}>
        <button type="button" onClick={() => setOpen(true)}>
          Capture page
        </button>
      </div>
    );
  }

  return (
    <div class="ta-x-capture" style={panelStyle(true)} role="dialog" aria-label="Capture page">
      {fieldLabels.map(([key, label, placeholder]) => (
        <label key={key} style={labelStyle}>
          {label}
          {key === 'name' || key === 'server' ? (
            <input
              style={fieldStyle}
              placeholder={placeholder}
              value={fields[key]}
              onInput={(event) => setFields({ ...fields, [key]: event.currentTarget.value })}
            />
          ) : (
            <textarea
              style={fieldStyle}
              rows={key === 'note' ? 4 : 2}
              placeholder={placeholder}
              value={fields[key]}
              onInput={(event) => setFields({ ...fields, [key]: event.currentTarget.value })}
            />
          )}
        </label>
      ))}
      <button type="button" onClick={() => void onCapture(fields).then(setSaid)}>
        Capture and download
      </button>{' '}
      <button type="button" onClick={() => setOpen(false)}>
        Close
      </button>
      <fieldset style={{ margin: '0.75rem 0 0', border: '1px solid #555' }}>
        <legend>Record the site's answers</legend>
        <label style={labelStyle}>
          Addresses containing (all of the site's if empty, signed out only)
          <input
            style={fieldStyle}
            placeholder="/ajaxfunctions"
            value={match}
            onInput={(event) => setMatch(event.currentTarget.value)}
          />
        </label>
        <button type="button" onClick={() => void onRecord(match).then(setSaid)}>
          Start recording
        </button>
        <label style={{ ...labelStyle, marginTop: '0.5rem' }}>
          File name (no .json)
          <input style={fieldStyle} value={recordName} onInput={(event) => setRecordName(event.currentTarget.value)} />
        </label>
        <button type="button" onClick={() => void onSaveRecording(recordName.trim()).then(setSaid)}>
          Stop and download
        </button>
      </fieldset>
      {said && (
        <p role="status" style={{ margin: '0.75rem 0 0', whiteSpace: 'pre-wrap' }}>
          {said}
        </p>
      )}
    </div>
  );
};
