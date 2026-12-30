import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App shell & lazy routing', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders AppShell navigation, Dashboard on root route, and switches desktop nav modes (sidebar -> top bar -> hidden)', async () => {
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

    // Move sidebar up to top navigation bar
    fireEvent.click(screen.getByRole('button', { name: /Move navigation to top bar/i }));
    expect(screen.queryByRole('complementary', { name: /Primary navigation/i })).not.toBeInTheDocument();
    expect(screen.getByRole('banner', { name: /Top navigation bar/i })).toBeInTheDocument();

    // Hide navigation completely -> floating restore buttons appear
    fireEvent.click(screen.getByRole('button', { name: /Hide top navigation bar/i }));
    expect(screen.queryByRole('banner', { name: /Top navigation bar/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show left sidebar/i }));
    expect(screen.getByRole('complementary', { name: /Primary navigation/i })).toBeInTheDocument();

    vi.restoreAllMocks();
  });
});
