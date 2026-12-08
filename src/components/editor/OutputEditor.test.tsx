import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Notify } from '../../types';
import { OutputEditor } from './OutputEditor';

const FILE_NAME = 'calculator.documented.ts';
const OUTPUT = 'const answer = 42;\n';

function mockClipboard() {
  return vi.spyOn(navigator.clipboard, 'writeText');
}

function renderOutput(overrides: Partial<Parameters<typeof OutputEditor>[0]> = {}) {
  const onDownload = vi.fn();
  const notify = vi.fn<Notify>();

  render(
    <OutputEditor
      value=""
      monacoLanguage="typescript"
      languageLabel="TypeScript"
      fileName={FILE_NAME}
      emptyHint="Documented source will appear here."
      notify={notify}
      onDownload={onDownload}
      {...overrides}
    />,
  );

  return { onDownload, notify };
}

describe('OutputEditor', () => {
  it('shows an empty state and disables copy/download without output', () => {
    renderOutput();

    expect(screen.getByText('Nothing generated yet')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy output to clipboard' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Download output' })).toBeDisabled();
  });

  it('renders output read-only with the right language, file path and actions', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    writeText.mockResolvedValue(undefined);
    const { onDownload, notify } = renderOutput({ value: OUTPUT });

    const editor = screen.getByRole('textbox', {
      name: 'Generated output editor (read only)',
    });
    expect(editor).toHaveAttribute('data-readonly', 'true');
    expect(editor).toHaveAttribute('data-language', 'typescript');
    expect(editor).toHaveAttribute('data-path', `output/${FILE_NAME}`);
    expect(editor).toHaveValue(OUTPUT);

    await user.click(screen.getByRole('button', { name: 'Copy output to clipboard' }));

    expect(writeText).toHaveBeenCalledWith(OUTPUT);
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Output copied', variant: 'success' }),
    );

    await user.click(screen.getByRole('button', { name: 'Download output' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('reports clipboard failures without pretending the copy succeeded', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    writeText.mockRejectedValueOnce(new Error('blocked'));
    const { notify } = renderOutput({ value: OUTPUT });

    await user.click(screen.getByRole('button', { name: 'Copy output to clipboard' }));

    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Copy failed', variant: 'error' }),
    );
  });
});
