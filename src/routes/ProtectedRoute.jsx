import { Navigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { Fragment, useEffect, useState } from "react";
import { auth } from "../firebase/firebase";

function ProtectedRoute({ children }) {
  const location = useLocation();
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  if (user === undefined) {
    return <div>Đang tải...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={location.pathname.startsWith("/workspaces") ? { next: `${location.pathname}${location.search}${location.hash}` } : undefined} />;
  }

  // Reset all private page state on account replacement, including copied
  // messages/documents and pending UI that cannot be guarded by one data hook.
  return <Fragment key={user.uid}>{children}</Fragment>;
}

export default ProtectedRoute;
