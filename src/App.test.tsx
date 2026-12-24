import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { addDaysISO, todayISO } from './domain/dates';
import { STORAGE_KEY, defaultAppData } from './domain/storage';
import type { StudySession } from './domain/types';
import { makeSession } from './test/fixtures';

const today = todayISO();

function seed(sessions: StudySession[], weeklyGoalHours = 10) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...defaultAppData(), sessions, settings: { weeklyGoalHours, theme: 'light' } }),
  );
}

function goTo(route: string) {
  act(() => {
    window.location.hash = `#${route}`;
    window.dispatchEvent(new Event('hashchange'));
  });
}

function storedSessions(): StudySession[] {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).sessions;
}

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
});

describe('StudySprint end-to-end UI flows', () => {
  it('adds a valid session, updates the dashboard and persists across remount', async () => {
    const user = userEvent.setup();
    goTo('add');
    const { unmount } = render(<App />);

    await user.type(screen.getByLabelText('Subject'), 'Mathematics');
    await user.type(screen.getByLabelText('Minutes studied'), '45');
    await user.click(screen.getByRole('radio', { name: /4 Good/ }));
    await user.click(screen.getByRole('button', { name: 'Save study session' }));

    expect(screen.getByRole('status')).toHaveTextContent('Logged 45 min of Mathematics.');
    expect(screen.getByLabelText('Subject')).toHaveValue('');

    expect(storedSessions()).toHaveLength(1);
    expect(storedSessions()[0]).toMatchObject({
      date: today,
      subject: 'Mathematics',
      minutes: 45,
      confidence: 4,
    });

    goTo('dashboard');
    expect(screen.getAllByText('0.8h').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Mathematics').length).toBeGreaterThan(0);
    expect(screen.getByText("You're 9h 15m short of this week's target.")).toBeInTheDocument();

    // Simulates browser refresh / reopening.
    unmount();
    render(<App />);
    expect(screen.getAllByText('0.8h').length).toBeGreaterThan(0);
    expect(screen.getByText("You're 9h 15m short of this week's target.")).toBeInTheDocument();
  });

  it('strictly validates form input and blocks duplicate submissions', async () => {
    const user = userEvent.setup();
    goTo('add');
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Save study session' }));
    expect(screen.getAllByText('Please enter a subject.').length).toBeGreaterThan(0);
    expect(screen.getByText('Please enter minutes studied.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Subject'), 'Physics');
    fireEvent.change(screen.getByLabelText('Minutes studied'), { target: { value: '-15' } });
    await user.click(screen.getByRole('button', { name: 'Save study session' }));
    expect(screen.getByText('Minutes must be a positive whole number.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Minutes studied'), { target: { value: '0' } });
    await user.click(screen.getByRole('button', { name: 'Save study session' }));
    expect(screen.getByText('Minutes must be greater than zero.')).toBeInTheDocument();

    const dateInput = screen.getByLabelText('Date studied');
    fireEvent.change(dateInput, { target: { value: addDaysISO(today, 1) } });
    await user.click(screen.getByRole('button', { name: 'Save study session' }));
    expect(screen.getByText('Future dates are not allowed.')).toBeInTheDocument();

    // Native date inputs sanitize impossible dates to empty; centralized
    // validation also rejects impossible YYYY-MM-DD strings directly (see validation.test.ts).
    fireEvent.change(dateInput, { target: { value: '2026-02-30' } });
    await user.click(screen.getByRole('button', { name: 'Save study session' }));
    expect(screen.getByText('Please choose a date.')).toBeInTheDocument();

    fireEvent.change(dateInput, { target: { value: today } });
    fireEvent.change(screen.getByLabelText('Minutes studied'), { target: { value: '30' } });
    await user.click(screen.getByRole('button', { name: 'Save study session' }));
    expect(storedSessions()).toHaveLength(1);

    // Exact duplicate submission is rejected.
    await user.type(screen.getByLabelText('Subject'), 'Physics');
    fireEvent.change(screen.getByLabelText('Minutes studied'), { target: { value: '30' } });
    await user.click(screen.getByRole('button', { name: 'Save study session' }));
    expect(screen.getByText(/This exact session already exists/)).toBeInTheDocument();
    expect(storedSessions()).toHaveLength(1);
  });

  it('edits, cancels deletion and deletes records with immediate recalculation', async () => {
    const user = userEvent.setup();
    const first = makeSession({ id: 's1', date: today, subject: 'Chemistry', minutes: 60, confidence: 2, createdAt: 200 });
    const second = makeSession({ id: 's2', date: addDaysISO(today, -2), subject: 'Biology', minutes: 30, confidence: 5, createdAt: 100 });
    seed([first, second]);
    goTo('history');
    render(<App />);

    expect(screen.getByTestId('result-count')).toHaveTextContent('2 of 2 sessions');

    // Edit first session.
    await user.click(screen.getByRole('button', { name: `Edit Chemistry session on ${today}` }));
    const dialog = screen.getByRole('dialog', { name: 'Edit study session' });
    await user.clear(within(dialog).getByLabelText('Minutes studied'));
    await user.type(within(dialog).getByLabelText('Minutes studied'), '120');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    goTo('dashboard');
    expect(screen.getAllByText('2.5h').length).toBeGreaterThan(0);

    // Cancel deletion.
    goTo('history');
    await user.click(screen.getByRole('button', { name: `Delete Chemistry session on ${today}` }));
    expect(screen.getByRole('dialog', { name: 'Delete this session?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByTestId('result-count')).toHaveTextContent('2 of 2 sessions');

    // Confirm deletion.
    await user.click(screen.getByRole('button', { name: `Delete Chemistry session on ${today}` }));
    await user.click(screen.getByRole('button', { name: 'Delete session' }));
    expect(screen.getByTestId('result-count')).toHaveTextContent('1 of 1 session');

    goTo('dashboard');
    expect(screen.getAllByText('0.5h').length).toBeGreaterThan(0);

    // Delete final record -> empty state and zeroed figures.
    goTo('history');
    await user.click(screen.getByRole('button', { name: `Delete Biology session on ${addDaysISO(today, -2)}` }));
    await user.click(screen.getByRole('button', { name: 'Delete session' }));
    expect(screen.getByText('No study sessions yet')).toBeInTheDocument();
    goTo('dashboard');
    expect(screen.getByText('0h')).toBeInTheDocument();
  });

  it('supports search, subject and date filters, combined filtering and clearing', async () => {
    const user = userEvent.setup();
    seed([
      makeSession({ id: '1', date: today, subject: 'Mathematics', minutes: 60 }),
      makeSession({ id: '2', date: addDaysISO(today, -2), subject: 'Applied Mathematics', minutes: 45 }),
      makeSession({ id: '3', date: addDaysISO(today, -10), subject: 'Biology', minutes: 30 }),
    ]);
    goTo('history');
    render(<App />);

    expect(screen.getByTestId('result-count')).toHaveTextContent('3 of 3 sessions');

    await user.type(screen.getByLabelText('Search by subject'), 'math');
    expect(screen.getByTestId('result-count')).toHaveTextContent('2 of 3 sessions matching filters');

    await user.selectOptions(screen.getByLabelText('Filter by subject'), 'Applied Mathematics');
    expect(screen.getByTestId('result-count')).toHaveTextContent('1 of 3 sessions matching filters');

    fireEvent.change(screen.getByLabelText('From date'), { target: { value: addDaysISO(today, -1) } });
    expect(screen.getByText('No matching sessions')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(screen.getByTestId('result-count')).toHaveTextContent('3 of 3 sessions');
  });

  it('updates weekly goal progress and smart alerts immediately', async () => {
    const user = userEvent.setup();
    seed([makeSession({ id: '1', date: today, subject: 'Physics', minutes: 120 })]);
    goTo('dashboard');
    render(<App />);

    expect(screen.getByText("You're 8h short of this week's target.")).toBeInTheDocument();

    goTo('goals');
    await user.clear(screen.getByLabelText('Target hours per week'));
    await user.type(screen.getByLabelText('Target hours per week'), '3');
    await user.click(screen.getByRole('button', { name: 'Save weekly goal' }));

    goTo('dashboard');
    expect(screen.getByText("You're 1h short of this week's target.")).toBeInTheDocument();

    goTo('goals');
    await user.clear(screen.getByLabelText('Target hours per week'));
    await user.type(screen.getByLabelText('Target hours per week'), '1');
    await user.click(screen.getByRole('button', { name: 'Save weekly goal' }));

    goTo('dashboard');
    expect(screen.getByText(/1h beyond this week's goal/)).toBeInTheDocument();
  });

  it('recovers safely from malformed localStorage while preserving valid records', () => {
    const valid = makeSession({ id: 'good', date: today, subject: 'History', minutes: 50, confidence: 4 });
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 2, sessions: [valid, { id: 'bad', minutes: -5 }], settings: { weeklyGoalHours: 10 } }),
    );
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent('1 invalid stored record was skipped.');
    expect(screen.getAllByText('0.8h').length).toBeGreaterThan(0);
  });
});
