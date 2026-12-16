import { BrowserRouter } from "react-router-dom";
import AuthProvider from "../context/auth/AuthProvider";

function AppProviders({ children }) {
  return (
    <BrowserRouter>
      <AuthProvider>
        {children}
      </AuthProvider>
    </BrowserRouter>
  );
}

export default AppProviders;