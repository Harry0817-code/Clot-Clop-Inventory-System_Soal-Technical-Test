import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { clearTokens, getAccessToken } from '../utils/network-data';

function LogoutButton({ authedUser, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();

  const isLoginPage = location.pathname === '/login';
  const isLoggedIn = Boolean(
    authedUser?.role ? authedUser.role !== 'guest' : getAccessToken()
  );

  if (isLoginPage || !isLoggedIn) {
    return null;
  }

  const handleLogoutClick = async () => {
    if (onLogout) {
      await onLogout();
      return;
    }

    clearTokens();
    navigate('/login');
  };

  return (
    <button
      type="button"
      className="btn-logout"
      onClick={handleLogoutClick}
    >
      <LogOut aria-hidden="true" />
      <span>Logout</span>
    </button>
  );
}

export default LogoutButton;
