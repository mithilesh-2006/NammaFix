// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeratorDashboardPage } from '../ModeratorDashboardPage';
import { ModeratorLoginPage } from '../ModeratorLoginPage';

const mockUseAuth = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: null,
}));

vi.mock('../../components/IssueMap', () => ({
  IssueMap: () => <div data-testid="mock-issue-map" />,
}));

vi.mock('../../services/issuesService', () => ({
  fetchIssues: vi.fn().mockResolvedValue([
    {
      id: 'issue-1',
      title: 'Pothole on 12th Main',
      description: 'Large pothole near crossing.',
      category: 'pothole',
      latitude: 12.97,
      longitude: 77.64,
      location_label: 'Indiranagar',
      status: 'reported',
      severity: 3,
      created_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      resolved_at: null,
      resolution_note: null,
      confirmation_count: 2,
    },
  ]),
  fetchIssueById: vi.fn().mockResolvedValue({
    id: 'issue-1',
    title: 'Pothole on 12th Main',
    description: 'Large pothole near crossing.',
    category: 'pothole',
    latitude: 12.97,
    longitude: 77.64,
    location_label: 'Indiranagar',
    status: 'reported',
    severity: 3,
    created_by: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    resolved_at: null,
    resolution_note: null,
    confirmation_count: 2,
    updates: [],
  }),
}));

describe('Moderator route authorization UI', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('redirects unauthenticated visitors from /moderator to /moderator/login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isModerator: false,
      role: null,
      loading: false,
      authError: null,
      demoModeratorActive: false,
      setDemoModeratorActive: vi.fn(),
      signIn: vi.fn(),
      signOut: vi.fn(),
      refreshAuth: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/moderator']}>
        <Routes>
          <Route path="/moderator" element={<ModeratorDashboardPage />} />
          <Route path="/moderator/login" element={<ModeratorLoginPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Moderator Sign In/i)).toBeTruthy();
  });

  it('shows Access denied and hides moderator controls for authenticated non-moderators', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'u-1', email: 'resident@example.com' },
      isModerator: false,
      role: null,
      loading: false,
      authError: null,
      demoModeratorActive: false,
      setDemoModeratorActive: vi.fn(),
      signIn: vi.fn(),
      signOut: vi.fn(),
      refreshAuth: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/moderator']}>
        <Routes>
          <Route path="/moderator" element={<ModeratorDashboardPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Access denied/i)).toBeTruthy();
    expect(screen.getByText(/resident@example.com/i)).toBeTruthy();
    expect(screen.queryByText(/Moderator Triage Dashboard/i)).toBeNull();
  });

  it('renders Moderator Triage Dashboard for authorized moderators', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'mod-1', email: 'mod@example.org' },
      isModerator: true,
      role: 'moderator',
      loading: false,
      authError: null,
      demoModeratorActive: false,
      setDemoModeratorActive: vi.fn(),
      signIn: vi.fn(),
      signOut: vi.fn(),
      refreshAuth: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/moderator']}>
        <Routes>
          <Route path="/moderator" element={<ModeratorDashboardPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Moderator Triage Dashboard/i)).toBeTruthy();
      expect(screen.getByText(/Acknowledge issue/i)).toBeTruthy();
    });
  });
});
