import { ShirtIcon, CalendarDays } from 'lucide-react';
import LogoutButton from './LogoutButton';

function HeaderComponent({ authedUser, onLogout }) {
  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="header-container">
      <div className="logo-header">
        <span className="logo-icon" aria-hidden="true">
          <ShirtIcon />
        </span>
        <p>Clot-Clop</p>
      </div>

      <div className="header-actions">
        <div className="date-header">
          <span className="date-icon" aria-hidden="true">
            <CalendarDays />
          </span>
          <span>{formattedDate}</span>
        </div>

        <LogoutButton authedUser={authedUser} onLogout={onLogout} />
      </div>
    </div>
  );
}

export default HeaderComponent;
