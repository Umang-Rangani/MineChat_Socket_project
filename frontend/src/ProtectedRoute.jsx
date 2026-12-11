import { Navigate, Outlet } from "react-router-dom";
import { useUser } from "./context/userProvider";
import Loading from "./components/Loading";

export default function ProtectedRoute() {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <Loading
        text="Loading your account..."
        subText="Please wait while we prepare your chats."
        fullScreen={true}
      />
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
