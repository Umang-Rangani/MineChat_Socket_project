import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./components/Header";

export default function UserLayout() {
  const location = useLocation();
  const isSignupPage = location.pathname === "/signup";

  return (
    <div className="h-dvh overflow-hidden bg-[#111b21]">
      {!isSignupPage && <Header />}

      <main
        className={`flex w-full ${
          isSignupPage ? "h-dvh" : "h-[calc(100dvh-64px)]"
        }`}
      >
        <Outlet />
      </main>
    </div>
  );
}
