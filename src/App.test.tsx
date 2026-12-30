import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App shell & lazy routing', () => {
  it('renders AppShell navigation and Dashboard on root route', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
    } as Response);

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('German Learning App').length).toBeGreaterThanOrEqual(1);
    expect(
      await screen.findByRole('heading', { name: /German Learning App/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Study German vocabulary, interactive A1–C2 grammar/i),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Flashcards/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /Courses/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /Settings/i }).length).toBeGreaterThanOrEqual(1);

    vi.restoreAllMocks();
  });
});
