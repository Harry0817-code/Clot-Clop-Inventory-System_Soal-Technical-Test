import { useEffect, useState } from 'react'
import { Route, Routes, Navigate, useNavigate } from 'react-router-dom'
import {
  getUserLogged,
  deleteRefreshToken,
  getRefreshToken,
  clearTokens,
} from './utils/network-data.js';
import { useAuth } from './hooks/useAuth.js';

import Loading from './components/Loading';
import HeaderComponent from './components/HeaderComponent'
import LoginPage from './pages/LoginPage'
import StaffDashboardPage from './pages/StaffDashboardPage'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import OwnerDashboardPage from './pages/OwnerDashboardPage.jsx';

function App() {
  const { fetchUser, setUser } = useAuth();
  const navigate = useNavigate();

  const [authedUser, setAuthedUser] = useState({});
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        await deleteRefreshToken(refreshToken);
      }
    } catch {
      // Tetap lanjut bersihkan sesi lokal jika request logout gagal
    } finally {
      clearTokens();
      setAuthedUser({ role: 'guest' });
      setUser({ role: 'guest' });
      setLoading(false);
      navigate('/login');
    }
  };

  useEffect(() => {
    async function fetchUserLogged() {
      setLoading(true);
      if (!localStorage.getItem("accessToken")) {
        setAuthedUser(prev => ({ ...prev, role: 'guest' }));
        setInitializing(false);
        setLoading(false);
        return;
      }

      const { data } = await getUserLogged();

      setAuthedUser(prev => ({ ...prev, ...data }));
      setInitializing(false);

      await fetchUser();
      setLoading(false);
    }

    fetchUserLogged();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (initializing) {
    return null;
  }

  const routeConfig = {
    guest: [
      { path: "/login", element: <LoginPage setAuthedUser={setAuthedUser} setLoading={setLoading} /> },
      { path: "/*", element: <Navigate to="/login" replace /> },
    ],
    staff: [
      { path: "/staff", element: <StaffDashboardPage /> },
      { path: "/*", element: <Navigate to="/staff" replace /> },
    ],
    admin: [
      { path: "/admin", element: <AdminDashboardPage /> },
      { path: "/*", element: <Navigate to="/admin" replace /> },
    ],
    owner: [
      { path: "/owner", element: <OwnerDashboardPage /> },
      { path: "/*", element: <Navigate to="/owner" replace /> },
    ]
  };
  const isRole = authedUser.role || "guest";
  const setRoute = routeConfig[isRole];
  return (
    <>
      <header>
        <HeaderComponent authedUser={authedUser} onLogout={handleLogout} />
      </header>
      <main>
        {loading ? <Loading status={'loading'} notif={'Loading...'} /> :
          <Routes>
            {setRoute.map((ele, idx) => (
              <Route key={idx} path={ele.path} element={ele.element} />
            ))}
            <Route path="/*" element={<p>404 | Not Found</p>} />
          </Routes>
        }
      </main>
    </>
  )
}

export default App
