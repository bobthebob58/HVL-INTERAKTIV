/**
 * Tests the hand-over dialog's repairs on the admin page (D-190): it says that it is working, also when it is opened
 * again for an activity whose hand-over is still on its way, and not after a success; a refusal that arrives after
 * the dialog was closed is not shown the next time it opens; and a hand-over that succeeds after its dialog was
 * closed is still reported, without closing another activity's open dialog.
 *
 * Spec: PROD-017, UD-006
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GONE, ID, LIVE, openAdminPage, page } from '../support/adminPage';
import { errorBody, type FakeAnswer } from '../support/fakeFetch';

const KARI = { userId: '0192f0c4-0000-7000-8000-00000000b002', displayName: 'Kari Kollega' };
const findGive = async (dialog: HTMLElement) => {
  fireEvent.change(within(dialog).getByLabelText('Søk etter tilsette ved HVL'), {
    target: { value: 'Kari' },
  });
  return within(dialog).findByRole('button', { name: 'Gi til Kari Kollega' }, { timeout: 2000 });
};

describe('[PROD-017] the hand-over dialog', () => {
  it('[PROD-017] says that it is working while the hand-over is on its way', async () => {
    // Arrange
    let answer: (value: FakeAnswer) => void = () => undefined;
    openAdminPage({
      'GET /api/admin/content': page([LIVE]),
      'GET /api/admin/people?q=Kari': { status: 200, body: { people: [KARI] } },
      [`POST /api/admin/content/${ID}/owner`]: () => new Promise<FakeAnswer>((resolve) => (answer = resolve)),
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Overlat «Celler og vev»' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(await findGive(dialog));
    const working = await within(dialog).findByText('Overlèt aktiviteten …');
    answer({ status: 200, body: { ownerName: 'Kari Kollega' } });
    // Assert
    expect(working.getAttribute('role')).toBe('status');
    expect(await screen.findByText('«Celler og vev» er overlaten til Kari Kollega.')).toBeTruthy();
  });

  it('[PROD-017] a refusal that arrives after the dialog was closed is not shown the next time it opens', async () => {
    // Arrange
    let answer: (value: FakeAnswer) => void = () => undefined;
    const refused = { status: 409, body: errorBody(409, 'hvl:owner-same', 'Hen eig aktiviteten frå før.') };
    openAdminPage({
      'GET /api/admin/content': page([LIVE, GONE]),
      'GET /api/admin/people?q=Kari': { status: 200, body: { people: [KARI] } },
      [`POST /api/admin/content/${ID}/owner`]: () => new Promise<FakeAnswer>((resolve) => (answer = resolve)),
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Overlat «Celler og vev»' }));
    fireEvent.click(await findGive(screen.getByRole('dialog')));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));
    answer(refused);
    await new Promise((resolve) => setTimeout(resolve, 20));
    fireEvent.click(screen.getByRole('button', { name: 'Overlat «Gamal quiz»' }));
    // Assert
    const reopened = screen.getByRole('dialog', { name: 'Overlate «Gamal quiz»' });
    expect(reopened.textContent).not.toContain('Hen eig aktiviteten frå før.');
    expect(within(reopened).queryByText('Overlèt aktiviteten …')).toBeNull();
  });

  it('[PROD-017] a hand-over that succeeds after its dialog was closed leaves another open dialog alone', async () => {
    // Arrange
    let answer: (value: FakeAnswer) => void = () => undefined;
    openAdminPage({
      'GET /api/admin/content': page([LIVE, GONE]),
      'GET /api/admin/people?q=Kari': { status: 200, body: { people: [KARI] } },
      [`POST /api/admin/content/${ID}/owner`]: () => new Promise<FakeAnswer>((resolve) => (answer = resolve)),
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Overlat «Celler og vev»' }));
    fireEvent.click(await findGive(screen.getByRole('dialog')));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Overlat «Gamal quiz»' }));
    answer({ status: 200, body: { ownerName: 'Kari Kollega' } });
    // Assert
    expect(await screen.findByText('«Celler og vev» er overlaten til Kari Kollega.')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Overlate «Gamal quiz»' })).toBeTruthy();
  });

  it('[PROD-017] reopened for an activity whose hand-over is on its way it says so, and after a success it does not', async () => {
    // Arrange
    let answer: (value: FakeAnswer) => void = () => undefined;
    openAdminPage({
      'GET /api/admin/content': page([LIVE]),
      'GET /api/admin/people?q=Kari': { status: 200, body: { people: [KARI] } },
      [`POST /api/admin/content/${ID}/owner`]: () => new Promise<FakeAnswer>((resolve) => (answer = resolve)),
    });
    const open = () => fireEvent.click(screen.getByRole('button', { name: 'Overlat «Celler og vev»' }));
    const working = () => within(screen.getByRole('dialog')).queryByText('Overlèt aktiviteten …');
    // Act
    await screen.findByRole('table');
    open();
    fireEvent.click(await findGive(screen.getByRole('dialog')));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));
    open();
    const whileOnItsWay = working();
    answer({ status: 200, body: { ownerName: 'Kari Kollega' } });
    await screen.findByText('«Celler og vev» er overlaten til Kari Kollega.');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    open();
    // Assert
    expect(whileOnItsWay).toBeTruthy();
    expect(working()).toBeNull();
  });
});
