import { Navigate, Outlet } from "react-router-dom";
import { useUser } from "./context/userProvider";
import Loading from "./components/Loading";

export default function GuestRoute() {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <Loading
        text="Please wait..."
        subText="Checking your account."
        fullScreen={true}
      />
    );
  }

  return user ? <Navigate to="/" replace /> : <Outlet />;
}
