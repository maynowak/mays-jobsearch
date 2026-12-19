import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import DashboardV2, { DEMO_USER } from './DashboardV2';
import Navbar from './Navbar';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

const authState = vi.hoisted(() => ({
  value: {
    isAuthenticated: false,
    isLoading: false,
    signoutRedirect: vi.fn(),
  } as {
    isAuthenticated: boolean;
    isLoading: boolean;
    signoutRedirect: ReturnType<typeof vi.fn>;
  },
}));
const signOutMock = vi.hoisted(() => vi.fn());

vi.mock('react-oidc-context', () => ({
  useAuth: () => authState.value,
}));

vi.mock('../lib/authFlow', () => ({
  signOut: signOutMock,
}));

function setMobile(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function mediaBlocks(source: string, query: string): string[] {
  const blocks: string[] = [];
  const needle = `@media (${query})`;
  let index = source.indexOf(needle);
  while (index !== -1) {
    const open = source.indexOf('{', index);
    if (open === -1) break;
    let depth = 0;
    let end = open;
    for (let i = open; i < source.length; i += 1) {
      if (source[i] === '{') depth += 1;
      else if (source[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    blocks.push(source.slice(open + 1, end));
    index = source.indexOf(needle, end);
  }
  return blocks;
}

function contrastRatio(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const value = hex.replace('#', '');
    const channels = [0, 2, 4]
      .map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255)
      .map((channel) =>
        channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      );
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a
  );
  return (lighter + 0.05) / (darker + 0.05);
}

function renderProfile(lang: 'de' | 'en' = 'de') {
  localStorage.setItem('mj-lang', lang);
  return render(
    <LangProvider>
      <DashboardV2
        user={DEMO_USER}
        isDemo
        cvSection={<section aria-label="Lebenslauf-Inhalt">CV</section>}
        applicationsSection={<section aria-label="Bewerbungen-Inhalt">Apps</section>}
        preferencesSection={<section aria-label="Profil-Inhalt">Prefs</section>}
      />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem('mj-lang', 'de');
  window.history.replaceState({}, '', '/profil');
  setMobile(false);
  authState.value = {
    isAuthenticated: false,
    isLoading: false,
    signoutRedirect: vi.fn(),
  };
  signOutMock.mockClear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('MOBILE_PROFILE_NAVIGATION_CONTRACT', () => {
  describe('UX-17 — clear mobile profile navigation selector', () => {
    it('labels the selector as Profilnavigation with explicit current area and switch label', () => {
      renderProfile();

      const mobileNav = document.querySelector('.dashboard-v2__mobile-nav') as HTMLElement;
      expect(mobileNav).toBeTruthy();
      expect(
        within(mobileNav).getByRole('heading', { name: 'Profilnavigation' })
      ).toBeInTheDocument();

      const select = screen.getByLabelText('Profilbereich wechseln') as HTMLSelectElement;
      expect(select).toHaveAttribute('id', 'dashboard-section-select');
      expect(select).toHaveAccessibleName('Profilbereich wechseln');
      expect(select).toHaveAttribute('aria-describedby', 'dashboard-section-current');

      const current = document.getElementById('dashboard-section-current');
      expect(current).toHaveTextContent('Aktueller Bereich:');
      expect(current).toHaveTextContent('Übersicht');
      expect(current).toHaveAttribute('aria-live', 'polite');

      const options = within(select).getAllByRole('option') as HTMLOptionElement[];
      expect(options.map((option) => option.value)).toEqual([
        'overview',
        'profile',
        'cv',
        'applications',
        'preferences',
        'settings',
      ]);
      for (const option of options) {
        expect(option).not.toBeDisabled();
      }
    });

    it('keeps every existing profile section selectable and updates the visible current area', () => {
      renderProfile();
      const select = screen.getByLabelText('Profilbereich wechseln') as HTMLSelectElement;
      const currentValue = document.querySelector(
        '.dashboard-section-switcher__current-value'
      ) as HTMLElement;

      const cases: Array<{ value: string; label: string; check?: () => void }> = [
        {
          value: 'profile',
          label: 'Mein Profil',
        },
        {
          value: 'cv',
          label: 'Lebenslauf',
          check: () =>
            expect(screen.getByRole('region', { name: 'Lebenslauf-Inhalt' })).toBeInTheDocument(),
        },
        {
          value: 'applications',
          label: 'Bewerbungen',
          check: () =>
            expect(screen.getByRole('region', { name: 'Bewerbungen-Inhalt' })).toBeInTheDocument(),
        },
        {
          value: 'preferences',
          label: 'Job-Präferenzen',
          check: () =>
            expect(screen.getByRole('region', { name: 'Profil-Inhalt' })).toBeInTheDocument(),
        },
        {
          value: 'settings',
          label: 'Einstellungen',
          check: () =>
            expect(screen.getByRole('heading', { name: 'Mein Konto' })).toBeInTheDocument(),
        },
        {
          value: 'overview',
          label: 'Übersicht',
        },
      ];

      for (const entry of cases) {
        fireEvent.change(select, { target: { value: entry.value } });
        expect(select.value).toBe(entry.value);
        expect(currentValue).toHaveTextContent(entry.label);
        const activeOption = Array.from(select.options).find(
          (option) => option.value === entry.value
        );
        expect(activeOption?.textContent).toContain('Aktuell');
        expect(
          Array.from(select.options)
            .filter((option) => option !== activeOption)
            .some((option) => option.textContent?.includes('Aktuell'))
        ).toBe(false);
        entry.check?.();
      }
    });

    it('provides the English labels as well', () => {
      renderProfile('en');

      expect(
        screen.getByRole('heading', { name: 'Profile navigation' })
      ).toBeInTheDocument();
      const select = screen.getByLabelText('Switch profile area') as HTMLSelectElement;
      const current = document.getElementById('dashboard-section-current');
      expect(current).toHaveTextContent('Current area:');
      expect(current).toHaveTextContent('Overview');
      expect(
        Array.from(select.options).find((option) => option.value === 'overview')?.textContent
      ).toContain('Current');
    });

    it('is keyboard focusable, native-select operable and issues no network call on switch', async () => {
      const fetchSpy = vi.fn(() => Promise.reject(new Error('unexpected network call')));
      const originalFetch = globalThis.fetch;
      globalThis.fetch = fetchSpy as unknown as typeof fetch;
      try {
        renderProfile();
        const select = screen.getByLabelText('Profilbereich wechseln') as HTMLSelectElement;
        select.focus();
        expect(select).toHaveFocus();
        expect(select.tabIndex).toBe(0);
        expect(select).not.toBeDisabled();

        fireEvent.change(select, { target: { value: 'applications' } });
        expect(screen.getByRole('region', { name: 'Bewerbungen-Inhalt' })).toBeInTheDocument();
        await Promise.resolve();
        expect(fetchSpy).not.toHaveBeenCalled();
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });

  describe('UX-18 — active section marked beyond colour', () => {
    it('marks the current area with text, glyph and weight in the mobile switcher', () => {
      renderProfile();

      const marker = document.querySelector(
        '.dashboard-section-switcher__current-marker'
      ) as HTMLElement;
      expect(marker).toHaveTextContent('✓');
      expect(marker).toHaveAttribute('aria-hidden', 'true');
      expect(document.querySelector('.dashboard-section-switcher__current-value')).toHaveClass(
        'dashboard-section-switcher__current-value'
      );
      expect(document.getElementById('dashboard-section-current')).toHaveTextContent(
        'Aktueller Bereich: Übersicht'
      );

      const select = screen.getByLabelText('Profilbereich wechseln') as HTMLSelectElement;
      fireEvent.change(select, { target: { value: 'preferences' } });
      expect(document.getElementById('dashboard-section-current')).toHaveTextContent(
        'Aktueller Bereich: Job-Präferenzen'
      );
      expect(
        Array.from(select.options).find((option) => option.value === 'preferences')?.textContent
      ).toContain('Aktuell');
    });

    it('marks the desktop sidebar active section with aria-current, glyph, weight, border and bar', () => {
      renderProfile();
      const navigation = screen.getByRole('navigation', { name: 'Navigieren' });
      const active = navigation.querySelector('[aria-current="page"]') as HTMLElement;
      expect(active).toHaveTextContent('Übersicht');
      const marker = active.querySelector('.ui-dashboard-navigation__active-marker');
      expect(marker).toHaveTextContent('✓');
      expect(marker).toHaveAttribute('aria-hidden', 'true');
      expect(navigation.querySelectorAll('[aria-current="page"]')).toHaveLength(1);

      const select = screen.getByLabelText('Profilbereich wechseln') as HTMLSelectElement;
      fireEvent.change(select, { target: { value: 'applications' } });
      const nextActive = navigation.querySelector('[aria-current="page"]') as HTMLElement;
      expect(nextActive).toHaveTextContent('Bewerbungen');
      expect(nextActive.querySelector('.ui-dashboard-navigation__active-marker')).toHaveTextContent(
        '✓'
      );
      expect(navigation.querySelectorAll('[aria-current="page"]')).toHaveLength(1);

      expect(css).toMatch(
        /\.dashboard-section-switcher\s*\{[^}]*border:\s*2px solid #ffffff;[^}]*background:\s*#f0fdfa;/
      );
      expect(css).toMatch(
        /\.dashboard-section-switcher__current-value\s*\{[^}]*font-weight:\s*800;/
      );
      expect(css).toMatch(
        /\.aurora-sidebar-item\.aurora-sidebar-active\s*\{[^}]*font-weight:\s*700;[^}]*\}/
      );
      expect(css).toMatch(
        /\.aurora-sidebar-item\.aurora-sidebar-active\s*\{[^}]*box-shadow:\s*inset 3px 0 0 color-mix\(in srgb, var\(--brand-dark\) 75%, var\(--text\)\);/
      );
      expect(css).toMatch(
        /\.ui-dashboard-navigation__active-marker\s*\{[^}]*background:\s*#0f766e;[^}]*color:\s*#ffffff;/
      );
    });

    it('keeps AA contrast for the new active markers and selector tokens', () => {
      expect(contrastRatio('#083344', '#f0fdfa')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio('#164e63', '#f0fdfa')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio('#1b2333', '#ffffff')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio('#ffffff', '#0f766e')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio('#0f766e', '#ecfdf5')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio('#1b2333', '#f0fdfa')).toBeGreaterThanOrEqual(4.5);
    });

    it('gives the mobile drawer active destination aria-current, glyph, bold style and accent bar', async () => {
      setMobile(true);
      authState.value = {
        isAuthenticated: true,
        isLoading: false,
        signoutRedirect: vi.fn(),
      };
      localStorage.setItem('mj-lang', 'de');

      render(
        <LangProvider>
          <Navbar route="profil" glass />
        </LangProvider>
      );

      const burger = screen.getByRole('button', { name: 'Menü öffnen' });
      fireEvent.click(burger);
      const menu = screen.getByRole('dialog', { name: 'Hauptnavigation' });
      const profileLink = within(menu).getByRole('link', { name: 'Profil' });
      expect(profileLink).toHaveAttribute('aria-current', 'page');
      expect(profileLink).toHaveClass('nav-link-active');
      const marker = profileLink.querySelector('.mobile-link__active-marker');
      expect(marker).toHaveTextContent('✓');
      expect(marker).toHaveAttribute('aria-hidden', 'true');
      const searchLink = within(menu).getByRole('link', { name: 'Suche' });
      expect(searchLink).not.toHaveAttribute('aria-current');
      expect(searchLink.querySelector('.mobile-link__active-marker')).toBeNull();

      profileLink.focus();
      expect(profileLink).toHaveFocus();

      fireEvent.keyDown(document, { key: 'Escape' });
      await waitFor(() => expect(burger).toHaveFocus());
      expect(screen.queryByRole('dialog')).toBeNull();

      expect(css).toMatch(
        /\.mobile-menu \.mobile-link\[aria-current="page"\],\s*\.mobile-menu \.mobile-link\.nav-link-active\s*\{[^}]*border-left:\s*4px solid #0f766e;[^}]*font-weight:\s*800;/
      );
      expect(css).toMatch(
        /\.mobile-link__active-marker\s*\{[^}]*background:\s*#0f766e;[^}]*color:\s*#ffffff;/
      );
    });

    it('marks the active search destination in the mobile drawer for the matcher route', () => {
      setMobile(true);
      render(
        <LangProvider>
          <Navbar route="matcher" glass />
        </LangProvider>
      );
      fireEvent.click(screen.getByRole('button', { name: 'Menü öffnen' }));
      const menu = screen.getByRole('dialog', { name: 'Hauptnavigation' });
      const searchLink = within(menu).getByRole('link', { name: 'Suche' });
      expect(searchLink).toHaveAttribute('aria-current', 'page');
      const marker = searchLink.querySelector('.mobile-link__active-marker');
      expect(marker).toHaveTextContent('✓');
      expect(marker).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('UX-19 — banner → profile navigation → help → workspace content', () => {
    it('renders the mobile navigation immediately after the Profil banner and before help/workspace', () => {
      const { container } = renderProfile();

      const banner = container.querySelector('.dashboard-v2__header') as HTMLElement;
      const mobileNav = container.querySelector('.dashboard-v2__mobile-nav') as HTMLElement;
      const helpControl = container.querySelector('.may-help-control') as HTMLElement;
      const layout = container.querySelector('.dashboard-v2__layout') as HTMLElement;
      const main = layout.querySelector('.dashboard-v2__main') as HTMLElement;

      expect(banner).toBeTruthy();
      expect(banner.querySelector('h1')).toHaveTextContent('Profil');
      expect(mobileNav.previousElementSibling).toBe(banner);
      expect(
        Boolean(banner.compareDocumentPosition(mobileNav) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).toBe(true);
      // K01: the standalone dashboard MOCEF navigation between profile hero
      // and profile navigation is removed; MOCEF stays reachable contextually.
      expect(container.querySelector('.dashboard-v2__mocef-nav')).toBeNull();
      expect(screen.queryByRole('navigation', { name: 'MOCEF-Navigation' })).toBeNull();
      expect(
        Boolean(mobileNav.compareDocumentPosition(helpControl) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).toBe(true);
      expect(
        Boolean(helpControl.compareDocumentPosition(layout) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).toBe(true);
      expect(
        Boolean(layout.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).toBe(true);
      expect(main).toBeTruthy();

      // No duplicated navigation controls: one mobile select, one desktop sidebar.
      expect(container.querySelectorAll('#dashboard-section-select')).toHaveLength(1);
      expect(screen.getAllByRole('navigation', { name: 'Navigieren' })).toHaveLength(1);
    });

    it('keeps the mobile/desktop class contract for 320, 390, 430, 768 and 1440 viewports', () => {
      // 320/390/430 sit inside max-width: 767px (mobile nav visible, sidebar replaced).
      const mobileBlocks = mediaBlocks(css, 'max-width: 767px').join('\n');
      expect(mobileBlocks).toMatch(/\.dashboard-v2__mobile-nav\s*\{\s*display:\s*block;/);
      expect(mobileBlocks).toMatch(/\.dashboard-v2__navigation-card\s*\{\s*display:\s*none;/);

      // 430 and below keep the compact panel padding but the 56px touch target.
      const compactBlocks = mediaBlocks(css, 'max-width: 430px').join('\n');
      expect(compactBlocks).toContain('.dashboard-section-switcher');
      expect(compactBlocks).toMatch(/min-height:\s*56px/);

      // 768 and 1440 stay on the desktop layout: mobile nav hidden, sticky sidebar shown.
      expect(css).toMatch(/\.dashboard-v2__mobile-nav\s*\{\s*display:\s*none;/);
      expect(css).toMatch(
        /\.dashboard-v2__layout\s*\{[^}]*grid-template-columns:\s*minmax\(210px,\s*0\.32fr\)\s*minmax\(0,\s*1fr\);/
      );
      expect(css).toMatch(
        /\.dashboard-section-switcher select\s*\{[^}]*min-height:\s*56px;/
      );
      expect(css).toMatch(
        /\.mobile-menu \.mobile-link\[aria-current="page"\][^{]*\{[^}]*border-left:\s*4px solid #0f766e;/
      );
    });
  });
});
