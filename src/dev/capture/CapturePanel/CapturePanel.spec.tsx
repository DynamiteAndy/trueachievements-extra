import { click, find, findByText, mountForTest, setHtml } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { CapturePanel, type CaptureFields } from './CapturePanel';

describe('CapturePanel', () => {
  const onCapture = vi.fn(async (fields: CaptureFields) => `saved ${fields.name}.html`);
  const onRecord = vi.fn(async (match: string) => `recording ${match}`);
  const onSaveRecording = vi.fn(async (name: string) => `saved ${name}.json`);
  const panel = <CapturePanel onCapture={onCapture} onRecord={onRecord} onSaveRecording={onSaveRecording} />;

  beforeEach(() => {
    setHtml('@ta-x-test-views/empty.html');
    onCapture.mockClear();
    onRecord.mockClear();
    onSaveRecording.mockClear();
  });

  const type = async (label: string, value: string): Promise<void> => {
    const field = find<HTMLInputElement | HTMLTextAreaElement>('input, textarea', findByText('label', label));
    await act(() => {
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  const press = (text: string): void => {
    click(findByText('button', text));
  };

  test('should start closed, as one button with a class the capture leaves out', () => {
    mountForTest(panel, document.body);

    expect(find('.ta-x-capture').textContent).toBe('Capture page');
  });

  test('should open, capture with the fields typed, and say what the capture did', async () => {
    mountForTest(panel, document.body);
    press('Capture page');
    await type('File name (no .html)', 'review');
    await type("What it's for, and what was cut", 'A review.');
    await type('Keep: one selector a line (all of the page if empty, signed out only)', '.newsitem');
    await type('Server HTML from (an address on the site; empty for the page as shown)', '?sbonly=1');
    press('Capture and download');

    expect(onCapture).toHaveBeenCalledExactlyOnceWith({
      name: 'review',
      note: 'A review.',
      keep: '.newsitem',
      rows: '',
      keepHidden: '',
      keepQuery: '',
      keepAttributes: '',
      server: '?sbonly=1'
    });
    await vi.waitFor(() => expect(find('[role="status"]').textContent).toBe('saved review.html'));
  });

  test('should start recording with the address typed, save under the name, and say what each did', async () => {
    mountForTest(panel, document.body);
    press('Capture page');
    await type("Addresses containing (all of the site's if empty, signed out only)", '/ajaxfunctions');
    press('Start recording');

    expect(onRecord).toHaveBeenCalledExactlyOnceWith('/ajaxfunctions');
    await vi.waitFor(() => expect(find('[role="status"]').textContent).toBe('recording /ajaxfunctions'));

    await type('File name (no .json)', ' answers ');
    press('Stop and download');

    expect(onSaveRecording).toHaveBeenCalledExactlyOnceWith('answers');
    await vi.waitFor(() => expect(find('[role="status"]').textContent).toBe('saved answers.json'));
  });

  // Over the site's own colour for a label, which can't be read on the panel
  test("should show every label in the panel's text colour", async () => {
    mountForTest(panel, document.body);
    await act(() => press('Capture page'));

    const labels = [...find('.ta-x-capture').querySelectorAll('label')];
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.filter((label) => label.style.color !== 'inherit')).toEqual([]);
  });

  test('should close back to its button', async () => {
    mountForTest(panel, document.body);
    press('Capture page');
    press('Close');

    expect(document.querySelectorAll('.ta-x-capture button')).toHaveLength(1);
  });
});
