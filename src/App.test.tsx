import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';
import { getLanguage } from './data/languages';
import { EMPTY_SOURCE_MESSAGE } from './services/generation';

function setup() {
  const user = userEvent.setup();
  render(<App />);
  return { user };
}

const sourceEditor = () =>
  screen.getByRole('textbox', { name: 'Source code editor' });

const sourceLanguageSelect = () =>
  screen.getByRole('combobox', { name: 'Source language' });

const targetLanguageSelect = () =>
  screen.getByRole('combobox', { name: 'Target language' });

const outputRegion = () => screen.getByRole('region', { name: 'Generated Output' });

describe('ARCANA workspace', () => {
  it('switches source language, highlighting, sample and file name immediately', async () => {
    const { user } = setup();

    expect(sourceEditor()).toHaveAttribute('data-language', 'python');
    expect(sourceEditor()).toHaveValue(getLanguage('python').sampleCode);

    await user.selectOptions(sourceLanguageSelect(), 'typescript');

    expect(sourceEditor()).toHaveAttribute('data-language', 'typescript');
    expect(sourceEditor()).toHaveValue(getLanguage('typescript').sampleCode);
    expect(screen.getByText('calculator.ts')).toBeInTheDocument();
    expect(within(outputRegion()).getByText('TypeScript')).toBeInTheDocument();
  });

  it('only shows Transmute target selection for Transmute and prevents identical languages', async () => {
    const { user } = setup();

    expect(screen.queryByRole('combobox', { name: 'Target language' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Transmute/ }));

    expect(targetLanguageSelect()).toHaveValue('javascript');
    expect(
      within(targetLanguageSelect()).getByRole('option', { name: /Python · source/ }),
    ).toBeDisabled();
    expect(within(outputRegion()).getByText('JavaScript')).toBeInTheDocument();

    // Changing the source onto the target auto-adjusts the target.
    await user.selectOptions(sourceLanguageSelect(), 'javascript');
    expect(targetLanguageSelect()).toHaveValue('python');
    expect(within(outputRegion()).getByText('Python')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Illuminate/ }));
    expect(screen.queryByRole('combobox', { name: 'Target language' })).not.toBeInTheDocument();
  });

  it('switches operation-specific configuration panels', async () => {
    const { user } = setup();

    expect(screen.getByText('Illuminate · Add Comments & Docstrings')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Google style' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Prove/ }));
    expect(screen.getByText('Prove · Generate Test Cases')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'pytest' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Google style' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Transmute/ }));
    expect(screen.getByText('Transmute · Port Code')).toBeInTheDocument();
    expect(targetLanguageSelect()).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'pytest' })).not.toBeInTheDocument();
  });

  it('configures documentation style and depth with a live description', async () => {
    const { user } = setup();

    expect(screen.getByText(/Standard · Detailed depth/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Google style' }));
    expect(screen.getByText(/Google style · Detailed depth/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Minimal' }));
    expect(screen.getByText(/Google style · Minimal depth/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'NumPy style' }));
    expect(screen.getByText(/NumPy style · Minimal depth/)).toBeInTheDocument();
  });

  it('adapts documentation styles to the source language', async () => {
    const { user } = setup();

    expect(screen.queryByRole('radio', { name: 'JSDoc' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Google style' }));
    expect(screen.getByRole('radio', { name: 'Google style' })).toBeChecked();

    await user.selectOptions(sourceLanguageSelect(), 'javascript');

    expect(screen.queryByRole('radio', { name: 'Google style' })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'JSDoc' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked();
  });

  it('offers language-specific frameworks for Prove', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /^Prove/ }));
    expect(screen.getByRole('radio', { name: 'pytest' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'unittest' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Jest' })).not.toBeInTheDocument();

    await user.selectOptions(sourceLanguageSelect(), 'javascript');
    expect(screen.getByRole('radio', { name: 'Jest' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Vitest' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'pytest' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Vitest' }));
    expect(screen.getByRole('radio', { name: 'Vitest' })).toBeChecked();
  });

  it('supports multiple test preferences and blocks an empty selection', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /^Prove/ }));

    const basic = screen.getByRole('checkbox', { name: 'Basic tests' });
    const edgeCases = screen.getByRole('checkbox', { name: 'Edge cases' });
    const boundary = screen.getByRole('checkbox', { name: 'Boundary conditions' });
    const generate = screen.getByRole('button', { name: 'Generate Prove output' });

    expect(basic).toBeChecked();
    expect(edgeCases).toBeChecked();
    expect(boundary).not.toBeChecked();
    expect(generate).toBeEnabled();

    await user.click(edgeCases);
    expect(edgeCases).not.toBeChecked();
    expect(generate).toBeEnabled();

    await user.click(basic);
    expect(generate).toBeDisabled();
    expect(
      screen.getAllByText(/Select at least one test preference/i).length,
    ).toBeGreaterThan(0);

    await user.click(boundary);
    expect(boundary).toBeChecked();
    expect(generate).toBeEnabled();
  });

  it('validates an empty source before enabling generation', async () => {
    const { user } = setup();

    // The pristine starter sample can be cleared without a warning.
    await user.click(screen.getByTitle('Clear source code'));

    expect(sourceEditor()).toHaveValue('');
    expect(screen.getByText('Your canvas is empty')).toBeInTheDocument();

    const generate = screen.getByRole('button', { name: 'Generate Illuminate output' });
    expect(generate).toBeDisabled();
    expect(screen.getByText(EMPTY_SOURCE_MESSAGE)).toBeInTheDocument();
  });

  it('prepares a typed request once and reports the pending AI integration', async () => {
    const { user } = setup();

    const generate = screen.getByRole('button', { name: 'Generate Illuminate output' });
    await user.click(generate);

    expect(generate).toBeDisabled();
    expect(generate).toHaveTextContent('Preparing…');

    // Duplicate submissions are ignored while a request is being prepared.
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(generate).toHaveTextContent('Preparing…');

    await waitFor(
      () =>
        expect(
          screen.getByText(/Request prepared — AI processing will be enabled/i),
        ).toBeInTheDocument(),
      { timeout: 3000 },
    );

    expect(screen.getByRole('button', { name: 'Generate Illuminate output' })).toBeEnabled();
    expect(screen.getByText('Illuminate request prepared')).toBeInTheDocument();
    expect(screen.getByText('Depth')).toBeInTheDocument();
    // No output is fabricated.
    expect(screen.getByText('Nothing generated yet')).toBeInTheDocument();
  });

  it('warns before clearing unsaved source code', async () => {
    const { user } = setup();

    const customCode = 'def custom():\n    return 42\n';
    fireEvent.change(sourceEditor(), { target: { value: customCode } });
    expect(screen.getByText('Edited')).toBeInTheDocument();

    await user.click(screen.getByTitle('Clear source code'));
    const dialog = screen.getByRole('dialog', { name: 'Clear source code?' });

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sourceEditor()).toHaveValue(customCode);

    await user.click(screen.getByTitle('Clear source code'));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Clear source code?' })).getByRole('button', {
        name: 'Clear code',
      }),
    );

    expect(sourceEditor()).toHaveValue('');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the provider settings dialog from the header', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    expect(screen.getByRole('dialog', { name: 'Provider Settings' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

