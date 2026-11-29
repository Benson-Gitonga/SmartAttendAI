import { render, screen, within } from '@testing-library/react';
import SideNav from './SideNav';
import BottomNav from './BottomNav';

describe('At-risk count in the menu', () => {
  it('shows a red count on At-risk students for the school admin', () => {
    render(<SideNav active="today" onChange={jest.fn()} role="admin" alertCount={4} />);
    const item = screen.getByRole('button', { name: /At-risk students/ });
    expect(within(item).getByLabelText('4 at risk')).toHaveTextContent('4');
  });

  it('shows the count on At-risk Students for a teacher too', () => {
    render(<SideNav active="dashboard" onChange={jest.fn()} role="teacher" alertCount={2} />);
    const item = screen.getByRole('button', { name: /At-risk Students/ });
    expect(within(item).getByLabelText('2 at risk')).toHaveTextContent('2');
  });

  it('shows nothing when no student is at risk', () => {
    render(<SideNav active="today" onChange={jest.fn()} role="admin" alertCount={0} />);
    expect(screen.queryByLabelText(/at risk$/)).not.toBeInTheDocument();
  });

  it('shows the count on the phone menu too, capped at 99+', () => {
    render(<BottomNav active="today" onChange={jest.fn()} role="admin" alertCount={120} />);
    expect(screen.getByLabelText('120 at risk')).toHaveTextContent('99+');
  });
});
