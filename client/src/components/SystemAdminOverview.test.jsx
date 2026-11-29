import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SystemAdminOverview from './SystemAdminOverview';
import * as service from '../services/systemAdminService';

jest.mock('../services/systemAdminService', () => ({
  getAllSchools: jest.fn(),
  approveSchool: jest.fn(),
  rejectSchool: jest.fn(),
  disableSchool: jest.fn(),
  enableSchool: jest.fn(),
  getSchoolInvites: jest.fn(),
  createSchoolInvite: jest.fn(),
  revokeSchoolInvite: jest.fn(),
  emailSchoolInvite: jest.fn(),
}));
const mockSignOut = jest.fn();
jest.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { username: 'ops@smartattend.ke' }, signOut: mockSignOut }),
}));
jest.mock('../hooks/useOnlineStatus', () => ({ useOnlineStatus: () => true }));

const KISUMU = {
  schoolId: 'school-1', name: 'Kisumu Day Secondary School', county: 'Kisumu', status: 'pending',
  adminName: 'Grace Achieng', adminEmail: 'g.achieng@kisumuday.ac.ke', adminPhone: '0712345678',
  createdAt: '2026-10-18 09:30:00', classCount: 0, studentCount: 0,
};
const KIBERA = {
  schoolId: 'school-2', name: 'Kibera Secondary School', county: 'Nairobi', status: 'active',
  createdAt: '2026-09-01 08:00:00', classCount: 3, studentCount: 120,
};
const MOI = {
  schoolId: 'school-3', name: 'Moi Girls', county: 'Uasin Gishu', status: 'inactive',
  reviewNote: 'Subscription lapsed', reviewedAt: '2026-10-10 12:00:00', reviewedBy: 'ops@smartattend.ke',
  createdAt: '2026-08-01 08:00:00', classCount: 2, studentCount: 80,
};

const listing = (schools) => ({
  schools,
  counts: ['pending', 'active', 'inactive', 'rejected'].reduce(
    (acc, s) => ({ ...acc, [s]: schools.filter((x) => x.status === s).length }), {}
  ),
});

const card = (name) => screen.getByText(name).closest('tr');

beforeEach(() => {
  service.getAllSchools.mockResolvedValue(listing([KISUMU, KIBERA, MOI]));
  service.getSchoolInvites.mockResolvedValue([]);
});

describe('SystemAdminOverview', () => {
  it('opens on the approval queue when a school is waiting', async () => {
    render(<SystemAdminOverview />);
    expect(await screen.findByText(KISUMU.name)).toBeInTheDocument();
    expect(screen.queryByText(KIBERA.name)).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Pending review/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('g.achieng@kisumuday.ac.ke')).toBeInTheDocument();
  });

  it('opens on every school when nothing is waiting', async () => {
    service.getAllSchools.mockResolvedValue(listing([KIBERA, MOI]));
    render(<SystemAdminOverview />);
    expect(await screen.findByText(KIBERA.name)).toBeInTheDocument();
    expect(screen.getByText(MOI.name)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /All schools/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('approves a school only after the confirmation, then reloads the list', async () => {
    const user = userEvent.setup();
    service.approveSchool.mockResolvedValue({ ...KISUMU, status: 'active' });
    render(<SystemAdminOverview />);

    await screen.findByText(KISUMU.name);
    await user.click(within(card(KISUMU.name)).getByRole('button', { name: 'Approve' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(`Are you sure you want to approve ${KISUMU.name}?`)).toBeInTheDocument();
    expect(service.approveSchool).not.toHaveBeenCalled();

    service.getAllSchools.mockResolvedValue(listing([{ ...KISUMU, status: 'active' }, KIBERA, MOI]));
    await user.click(within(dialog).getByRole('button', { name: 'Yes, approve' }));

    expect(service.approveSchool).toHaveBeenCalledWith('school-1', { note: '' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(service.getAllSchools).toHaveBeenCalledTimes(2);
  });

  it('cancelling the confirmation changes nothing', async () => {
    const user = userEvent.setup();
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    await user.click(within(card(KISUMU.name)).getByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(service.approveSchool).not.toHaveBeenCalled();
  });

  it('will not reject without a reason', async () => {
    const user = userEvent.setup();
    service.rejectSchool.mockResolvedValue({ ...KISUMU, status: 'rejected' });
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    await user.click(within(card(KISUMU.name)).getByRole('button', { name: 'Reject' }));

    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Yes, reject' });
    expect(confirm).toBeDisabled();

    await user.type(within(dialog).getByLabelText('Reason for rejecting'), 'Not on the ministry register');
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(service.rejectSchool).toHaveBeenCalledWith('school-1', {
      note: 'Not on the ministry register',
    });
  });

  it('offers disable for an active school and enable for a disabled one', async () => {
    const user = userEvent.setup();
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    await user.click(screen.getByRole('tab', { name: /All schools/ }));

    expect(within(card(KIBERA.name)).getByRole('button', { name: 'Disable' })).toBeInTheDocument();
    expect(within(card(KIBERA.name)).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(within(card(MOI.name)).getByRole('button', { name: 'Enable' })).toBeInTheDocument();
    expect(within(card(MOI.name)).getByText('Subscription lapsed')).toBeInTheDocument();
  });

  it('shows the server error inside the dialog and keeps it open', async () => {
    const user = userEvent.setup();
    service.disableSchool.mockRejectedValue(new Error('This school changed since the list loaded. Refresh and try again.'));
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    await user.click(screen.getByRole('tab', { name: /Active/ }));
    await user.click(within(card(KIBERA.name)).getByRole('button', { name: 'Disable' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, disable' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('changed since the list loaded');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('searches by school, county or admin', async () => {
    const user = userEvent.setup();
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    await user.click(screen.getByRole('tab', { name: /All schools/ }));
    await user.type(screen.getByLabelText('Search schools'), 'uasin');
    expect(screen.getByText(MOI.name)).toBeInTheDocument();
    expect(screen.queryByText(KIBERA.name)).not.toBeInTheDocument();
  });

  it('asks before disabling a school, with a red confirm button', async () => {
    const user = userEvent.setup();
    service.disableSchool.mockResolvedValue({ ...KIBERA, status: 'inactive' });
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    await user.click(screen.getByRole('tab', { name: /Active/ }));

    const disable = within(card(KIBERA.name)).getByRole('button', { name: 'Disable' });
    expect(disable).toHaveClass('sys-btn--danger');
    await user.click(disable);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(`Are you sure you want to disable ${KIBERA.name}?`)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Yes, disable' })).toHaveClass('sa-btn--danger');
    expect(service.disableSchool).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Yes, disable' }));
    expect(service.disableSchool).toHaveBeenCalledWith('school-2', { note: '' });
  });

  it('asks before signing out, and stays signed in on cancel', async () => {
    const user = userEvent.setup();
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(screen.getByText('Are you sure you want to sign out?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockSignOut).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await user.click(screen.getByRole('button', { name: 'Yes, sign out' }));
    expect(mockSignOut).toHaveBeenCalled();
  });

  it('Escape closes the dialog without doing anything', async () => {
    const user = userEvent.setup();
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    await user.click(within(card(KISUMU.name)).getByRole('button', { name: 'Approve' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(service.approveSchool).not.toHaveBeenCalled();
  });

  it('signs out when the server says the sign-in has ended', async () => {
    service.getAllSchools.mockRejectedValue(Object.assign(new Error('Your system admin sign-in has ended.'), { code: 'UNAUTHORIZED' }));
    render(<SystemAdminOverview />);
    await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('opens the details panel from a row, with the same actions', async () => {
    const user = userEvent.setup();
    render(<SystemAdminOverview />);
    await user.click(await screen.findByRole('button', { name: KISUMU.name }));
    const panel = screen.getByRole('dialog', { name: `${KISUMU.name} details` });
    expect(within(panel).getByText('0712345678')).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: 'Approve' }));
    expect(screen.getByText(`Are you sure you want to approve ${KISUMU.name}?`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(within(panel).getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('dialog', { name: `${KISUMU.name} details` })).not.toBeInTheDocument();
  });

  it('holds approval until the applicant has confirmed their email', async () => {
    service.getAllSchools.mockResolvedValue(listing([{ ...KISUMU, adminEmailVerified: false }, KIBERA]));
    render(<SystemAdminOverview />);
    await screen.findByText(KISUMU.name);
    expect(within(card(KISUMU.name)).getByText('Email not confirmed')).toBeInTheDocument();
    expect(within(card(KISUMU.name)).getByRole('button', { name: 'Approve' })).toBeDisabled();
    expect(within(card(KISUMU.name)).getByRole('button', { name: 'Reject' })).toBeEnabled();
  });

  it('shows who is signed in', async () => {
    render(<SystemAdminOverview />);
    expect(await screen.findByText('ops@smartattend.ke')).toBeInTheDocument();
  });

  it('says so when the server cannot be reached', async () => {
    service.getAllSchools.mockRejectedValue(new Error('network down'));
    render(<SystemAdminOverview />);
    expect(await screen.findByRole('alert')).toHaveTextContent('network down');
  });

  it('creates a school invite code and shows it once with ways to send it', async () => {
    const user = userEvent.setup();
    service.createSchoolInvite.mockResolvedValue({
      id: 1, code: 'K7QM-4XPA', expiresAt: '2026-11-18T00:00:00Z', email: 'principal@benson.ac.ke', schoolName: 'Benson Secondary School',
    });
    render(<SystemAdminOverview />);
    await user.click(await screen.findByRole('button', { name: /Invite a school/ }));
    await user.type(screen.getByLabelText(/School name/), 'Benson Secondary School');
    await user.type(screen.getByLabelText(/Their email/), 'principal@benson.ac.ke');
    await user.click(screen.getByRole('button', { name: 'Create invite code' }));

    expect(service.createSchoolInvite).toHaveBeenCalledWith({ schoolName: 'Benson Secondary School', email: 'principal@benson.ac.ke', note: '' });
    expect(await screen.findByLabelText('Invite code')).toHaveTextContent('K7QM-4XPA');
    expect(service.getSchoolInvites).toHaveBeenCalledTimes(2);
  });

  const issueInvite = async (user, invite) => {
    service.createSchoolInvite.mockResolvedValue({ id: 1, code: 'K7QM-4XPA', expiresAt: '2026-11-18T00:00:00Z', email: null, schoolName: null, ...invite });
    render(<SystemAdminOverview />);
    await user.click(await screen.findByRole('button', { name: /Invite a school/ }));
    await user.click(screen.getByRole('button', { name: 'Create invite code' }));
    await screen.findByLabelText('Invite code');
  };

  it('Email asks for the address and sends the code from SmartAttend', async () => {
    const user = userEvent.setup();
    service.emailSchoolInvite.mockResolvedValue({ sent: true, to: 'head@moi.ac.ke' });
    await issueInvite(user);
    await user.click(screen.getByRole('button', { name: 'Email' }));
    const send = screen.getByRole('button', { name: 'Send email' });
    expect(send).toBeDisabled();
    await user.type(screen.getByLabelText('Send to'), 'head@moi.ac.ke');
    await user.click(send);
    expect(service.emailSchoolInvite).toHaveBeenCalledWith(1, { code: 'K7QM-4XPA', email: 'head@moi.ac.ke' });
    expect(await screen.findByText('Sent to head@moi.ac.ke.')).toBeInTheDocument();
  });

  it('Email is filled in, and fixed, when the invite is for one address', async () => {
    const user = userEvent.setup();
    await issueInvite(user, { email: 'principal@benson.ac.ke' });
    await user.click(screen.getByRole('button', { name: 'Email' }));
    expect(screen.getByLabelText('Send to')).toHaveValue('principal@benson.ac.ke');
    expect(screen.getByLabelText('Send to')).toHaveAttribute('readonly');
  });

  it('shows why an email could not be sent', async () => {
    const user = userEvent.setup();
    service.emailSchoolInvite.mockRejectedValue(new Error('The email could not be sent.'));
    await issueInvite(user);
    await user.click(screen.getByRole('button', { name: 'Email' }));
    await user.type(screen.getByLabelText('Send to'), 'head@moi.ac.ke{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be sent');
    expect(screen.getByLabelText('Invite code')).toBeInTheDocument(); // Enter did not close the dialog
  });

  it('WhatsApp and SMS ask for a number and open with it filled in', async () => {
    const user = userEvent.setup();
    await issueInvite(user);
    await user.click(screen.getByRole('button', { name: 'WhatsApp' }));
    expect(screen.getByRole('button', { name: 'Open WhatsApp' })).toBeDisabled();
    await user.type(screen.getByLabelText('Their phone number'), '0712 345 678');
    const wa = screen.getByRole('link', { name: 'Open WhatsApp' }).getAttribute('href');
    expect(wa).toMatch(/^https:\/\/wa\.me\/254712345678\?text=/);
    expect(wa).toContain(encodeURIComponent('#/join/K7QM-4XPA'));

    await user.click(screen.getByRole('button', { name: 'SMS' }));
    expect(screen.getByRole('link', { name: 'Open SMS' }).getAttribute('href')).toMatch(/^sms:0712 345 678\?&body=/);
  });

  it('lists invite codes and cancels one that is still waiting', async () => {
    const user = userEvent.setup();
    service.getSchoolInvites.mockResolvedValue([
      { id: 2, schoolName: 'Benson Secondary School', email: null, state: 'ok', createdAt: '2026-11-11 08:00:00', expiresAt: '2026-11-18T08:00:00Z', createdBy: 'sysadmin' },
      { id: 1, schoolName: null, registeredSchoolName: 'Nyeri High', state: 'used', createdAt: '2026-11-01 08:00:00', usedAt: '2026-11-02 08:00:00', expiresAt: '2026-11-08T08:00:00Z' },
    ]);
    service.revokeSchoolInvite.mockResolvedValue({ id: 2, state: 'revoked' });
    render(<SystemAdminOverview />);
    const list = await screen.findByRole('region', { name: 'School invite codes' });
    expect(within(list).getByText('Nyeri High')).toBeInTheDocument();
    expect(within(list).getAllByRole('button', { name: 'Cancel code' })).toHaveLength(1);
    await user.click(within(list).getByRole('button', { name: 'Cancel code' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    expect(service.revokeSchoolInvite).toHaveBeenCalledWith(2);
  });
});
