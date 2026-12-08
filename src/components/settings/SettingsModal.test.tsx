import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useByokSettings } from '../../hooks/useByokSettings';
import type { Notify } from '../../types';
import { SettingsModal } from './SettingsModal';

function renderSettings(notify: Notify = vi.fn<Notify>()) {
  const onClose = vi.fn();

  function Harness() {
    const controller = useByokSettings();
    return <SettingsModal open onClose={onClose} controller={controller} notify={notify} />;
  }

  render(<Harness />);
  return { notify, onClose };
}

describe('SettingsModal', () => {
  it('renders the dialog with DeepSeek defaults and a masked key', () => {
    renderSettings();

    expect(screen.getByRole('dialog', { name: 'Provider Settings' })).toBeInTheDocument();
    expect(screen.getByLabelText('Provider')).toHaveValue('deepseek');
    expect(screen.getByLabelText('API endpoint')).toHaveValue('https://api.deepseek.com/v1');
    expect(screen.getByLabelText('Model ID')).toHaveValue('deepseek-chat');

    const apiKey = screen.getByLabelText('API key');
    expect(apiKey).toHaveAttribute('type', 'password');
    expect(screen.getByText(/Provider connections are not wired yet/i)).toBeInTheDocument();
  });

  it('updates endpoint and model when the provider changes', async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.selectOptions(screen.getByLabelText('Provider'), 'openai');

    expect(screen.getByLabelText('API endpoint')).toHaveValue('https://api.openai.com/v1');
    expect(screen.getByLabelText('Model ID')).toHaveValue('gpt-4o-mini');

    await user.selectOptions(screen.getByLabelText('Provider'), 'anthropic');
    expect(screen.getByLabelText('API endpoint')).toHaveValue('https://api.anthropic.com/v1');
    expect(screen.getByLabelText('Model ID')).toHaveValue('claude-3-5-sonnet-latest');
  });

  it('allows a custom endpoint and model for OpenAI-compatible providers', async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.selectOptions(
      screen.getByLabelText('Provider'),
      'custom',
    );

    const endpoint = screen.getByLabelText('API endpoint');
    const model = screen.getByLabelText('Model ID');
    expect(endpoint).toHaveValue('');
    expect(model).toHaveValue('');

    await user.type(endpoint, 'http://localhost:8080/v1');
    await user.type(model, 'local-model');

    expect(endpoint).toHaveValue('http://localhost:8080/v1');
    expect(model).toHaveValue('local-model');
  });

  it('toggles API key visibility', async () => {
    const user = userEvent.setup();
    renderSettings();

    const apiKey = screen.getByLabelText('API key');
    await user.type(apiKey, 'sk-arcana-test');
    expect(apiKey).toHaveAttribute('type', 'password');

    const showButton = screen.getByRole('button', { name: 'Show API key' });
    expect(showButton).toHaveAttribute('aria-pressed', 'false');
    await user.click(showButton);

    expect(apiKey).toHaveAttribute('type', 'text');
    expect(apiKey).toHaveValue('sk-arcana-test');

    const hideButton = screen.getByRole('button', { name: 'Hide API key' });
    expect(hideButton).toHaveAttribute('aria-pressed', 'true');
    await user.click(hideButton);
    expect(apiKey).toHaveAttribute('type', 'password');
  });

  it('keeps Test Connection as an honest placeholder', async () => {
    const user = userEvent.setup();
    const { notify } = renderSettings();

    const testButton = screen.getByRole('button', { name: 'Test Connection' });
    expect(testButton).toBeDisabled();

    await user.type(screen.getByLabelText('API key'), 'sk-arcana-test');
    expect(testButton).toBeEnabled();

    await user.click(testButton);

    expect(screen.getByText(/Connection testing is not available yet/i)).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Connection test unavailable', variant: 'info' }),
    );
    expect(screen.queryByText(/connected successfully/i)).not.toBeInTheDocument();
  });

  it('saves in memory only — no storage and no network', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const { notify } = renderSettings();

    await user.type(screen.getByLabelText('API key'), 'sk-arcana-test');
    await user.click(screen.getByRole('button', { name: 'Save Configuration' }));

    expect(screen.getByText(/held in memory for this session only/i)).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success' }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('closes via the close control and Escape', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSettings();

    await user.click(screen.getByRole('button', { name: 'Close settings' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
