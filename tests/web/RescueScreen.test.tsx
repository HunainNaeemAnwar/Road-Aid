// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHandlers } from '@/api/handlers';
import { mockRescueService } from '@/api/mock-service';
import RescueScreen from '@/web/RescueScreen';

function createMockFetch() {
  const handlers = createHandlers(mockRescueService);
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const req = new Request(`http://localhost${url}`, init);

    if (url === '/api/triage') return handlers.triage(req);
    if (url === '/api/dispatch/next') return handlers.dispatchNext(req);
    if (url === '/api/dispatch/respond') return handlers.dispatchRespond(req);
    if (url === '/api/job/complete') return handlers.completeJob(req);
    if (url === '/api/demo/reset') return handlers.resetDemo();
    if (url.startsWith('/api/job/')) {
      const id = url.replace('/api/job/', '');
      return handlers.getJob(req, id);
    }
    return new Response('Not found', { status: 404 });
  });
}

describe('A2-04 Mobile-First RescueScreen UI', () => {
  beforeEach(async () => {
    await mockRescueService.resetDemo();
    vi.stubGlobal('fetch', createMockFetch());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders intake with 5 landmarks and 4 quick-tap buttons, then completes Karsaz timeout cascade -> accept -> wa.me -> done -> reset', async () => {
    render(<RescueScreen />);

    expect(screen.getByText(/Road-Aid KHI/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Puncture/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Jumpstart/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Safe-Spot/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Mechanical\/Tow/i })
    ).toBeInTheDocument();

    const textarea = screen.getByPlaceholderText(/Karsaz/i);
    fireEvent.change(textarea, {
      target: {
        value: 'Raat ke 2 baje akeli hun Karsaz par, gari start nahi ho rahi',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Request Rescue/i }));

    await waitFor(() => {
      expect(screen.getByText(/STAY IN VEHICLE/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Rs\. 1,250/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Dispatch Verified Partner/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Bismillah Auto & Battery Rescue/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/OFFERED • 10s/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Timeout$/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Al-Madina 24\/7 Tyre & Jumpstart/i)
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Accept$/i }));

    await waitFor(() => {
      expect(screen.getByText(/4829/)).toBeInTheDocument();
    });

    const alertLink = screen.getByRole('link', {
      name: /Share Family Safety Alert/i,
    });
    expect(alertLink).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/?text=')
    );

    fireEvent.click(screen.getByRole('button', { name: /Mark Done/i }));
    await waitFor(() => {
      expect(screen.getByText(/Rescue Completed/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Reset Demo/i }));
    await waitFor(() => {
      expect(screen.queryByText(/STAY IN VEHICLE/i)).not.toBeInTheDocument();
    });
  });

  it('shows fallback notice when triage returns fallbackUsed=true', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: RequestInfo | URL) => {
        if (String(url) === '/api/triage') {
          const res = await mockRescueService.triage({
            landmarkId: 'lm-karsaz',
            quickTap: { vehicle: 'car', service: 'puncture' },
          });
          return new Response(
            JSON.stringify({ ...res, fallbackUsed: true }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      })
    );

    render(<RescueScreen />);
    fireEvent.click(screen.getByRole('button', { name: /Puncture/i }));

    await waitFor(() => {
      expect(screen.getByText(/Quick-tap fallback active/i)).toBeInTheDocument();
    });
  });
});
