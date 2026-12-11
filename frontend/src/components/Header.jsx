import React from "react";
import { CircleDashed, LogOut, MessageCircle } from "lucide-react";
import { useUser } from "../context/userProvider";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Header() {
  const { logout, user } = useUser();
  const navigate = useNavigate();
  const location = useLocation();

  const isChatActive = location.pathname === "/";
  const isStatusActive = location.pathname === "/status";
  const isProfileActive = location.pathname === "/profile";

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

  const userHandle = () => {
    navigate("/profile");
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#2a3942] bg-[#202c33] px-3 sm:px-5">
      {/* LOGO */}

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="flex size-9 sm:size-10 items-center justify-center rounded-full bg-[#00a884]">
          <MessageCircle size={21} className="text-white" strokeWidth={2.5} />
        </div>

        <Link
          to="/"
          className="text-lg sm:text-xl font-semibold text-[#e9edef]"
        >
          MineChat
        </Link>
      </div>

      {/* HEADER MENU */}

      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        {/* Chats */}

        <button
          onClick={() => navigate("/")}
          type="button"
          className={`flex items-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 transition ${
            isChatActive
              ? "bg-[#2a3942] text-white"
              : "text-[#aebac1] hover:bg-[#2a3942] hover:text-white"
          }`}
        >
          <MessageCircle size={19} />
          <span className="hidden sm:inline text-sm font-medium">Chats</span>
        </button>

        {/* Status */}

        <Link
          to="/status"
          className={`flex items-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 transition ${
            isStatusActive
              ? "bg-[#2a3942] text-white"
              : "text-[#aebac1] hover:bg-[#2a3942] hover:text-white"
          }`}
        >
          <CircleDashed size={19} />
          <span className="hidden sm:inline text-sm font-medium">Status</span>
        </Link>

        {/* Profile */}

        <div
          onClick={userHandle}
          className={`cursor-pointer rounded-lg p-1.5 transition ${
            isProfileActive
              ? "bg-[#2a3942] text-white"
              : "text-[#aebac1] hover:bg-[#2a3942] hover:text-white"
          }`}
        >
          {user && (
            <div className="flex items-center gap-2 sm:gap-3">
              {!user.image ? (
                <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full bg-[#dfe5e7] text-base sm:text-lg font-semibold text-[#54656f]">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
              ) : (
                <div className="size-9 sm:size-10 shrink-0 overflow-hidden rounded-full bg-[#dfe5e7]">
                  <img
                    src={`${BACKEND_URL}${user.image}`}
                    alt={user.name}
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                </div>
              )}

              {/* User Info */}

              <div className="hidden lg:flex min-w-0 flex-col">
                <h1 className="max-w-36 truncate text-sm font-semibold text-white">
                  {user.name}
                </h1>

                <p className="max-w-36 truncate text-xs font-normal text-[#8696a0]">
                  {user.email}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Logout */}

        <button
          title="logout"
          onClick={logout}
          type="button"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#aebac1] transition hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}
