import React, { useEffect, useState } from "react";
import { useUser } from "../context/userProvider";
import { axiosInstance } from "../config/axiosConfig";
import { Link, useNavigate } from "react-router-dom";
import {
  Cake,
  Mail,
  Pencil,
  Phone,
  UserRound,
  Users,
  MessageCircle,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import Loading from "./Loading";

export default function UserProfile() {
  const { user } = useUser();
  const [usersData, setUsersData] = useState([]);
  const navigate = useNavigate();
  const [shimmer, setShimmer] = useState(false);

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

  const getMediaUrl = (url) => {
    if (!url) return "";

    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }

    return `${BACKEND_URL}${url}`;
  };

  // ! Users Logic
  const getUsersData = async () => {
    try {
      setShimmer(true);

      const res = await axiosInstance.get("/users");
      setUsersData(res.data);
    } catch (error) {
      console.log(error);
    } finally {
      setShimmer(false);
    }
  };

  useEffect(() => {
    getUsersData();
  }, []);

  if (shimmer) {
    return (
      <Loading
        text="Loading Profile..."
        subText="Please wait while we load your profile and contacts."
      />
    );
  }

  return (
    <div className="h-full min-h-0 w-full overflow-y-auto bg-[#f4f7f8] p-2 sm:p-4 lg:overflow-hidden lg:p-5">
      {/* MAIN GRID */}
      <div className="mx-auto grid min-h-full w-full max-w-[1600px] grid-cols-1 content-start gap-3 sm:gap-4 lg:h-full lg:min-h-0 lg:flex-1 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
        {/* LEFT PROFILE CARD */}
        <aside className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e0e8e8] bg-white shadow-sm lg:min-h-0">
          {/* PROFILE BANNER */}
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#075e54] via-[#087e70] to-[#00a884] px-5 pb-10 pt-5 sm:px-6 sm:pt-6">
            <div className="absolute -right-10 -top-12 size-40 rounded-full border-[24px] border-white/5" />
            <div className="absolute -bottom-16 -left-10 size-36 rounded-full bg-white/5" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[2px] text-white/70 sm:text-xs">
                  Account
                </p>

                <h1 className="mt-1 text-xl font-bold text-white sm:text-2xl">
                  My Profile
                </h1>
              </div>

              <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-sm">
                <UserRound size={21} />
              </div>
            </div>
          </div>

          {/* USER DETAILS */}
          {user && (
            <div className="relative flex flex-col px-4 pb-4 sm:px-5 sm:pb-5 lg:min-h-0 lg:flex-1">
              {/* PROFILE IMAGE */}
              <div className="-mt-9 mb-3 flex items-end justify-between gap-2">
                {!user.image ? (
                  <div className="flex size-[76px] shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-[#e0f2ed] text-3xl font-bold text-[#087e70] shadow-sm">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>
                ) : (
                  <div className="size-[76px] shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-[#e0f2ed] shadow-sm">
                    <img
                      src={getMediaUrl(user.image)}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <span className="mb-1 flex items-center gap-1 rounded-full bg-[#e7f8f1] px-2 py-1 text-[9px] font-semibold text-[#07805e] sm:px-2.5 sm:text-[10px]">
                  <ShieldCheck size={12} />
                  MY ACCOUNT
                </span>
              </div>

              <h2 className="truncate text-lg font-bold text-[#172b2b] sm:text-xl">
                {user.name}
              </h2>

              <p className="mt-1 text-xs text-[#829194]">
                Personal information
              </p>

              <div className="my-4 h-px shrink-0 bg-[#edf1f1]" />

              {/* DETAILS */}
              <div className="flex flex-col gap-2.5 sm:gap-3">
                {/* EMAIL */}
                <div className="flex min-w-0 items-center gap-3 rounded-xl bg-[#f6f9f9] p-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#e3f5ef] text-[#07876c]">
                    <Mail size={17} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[#91a0a2]">
                      Email Address
                    </p>

                    <p className="mt-0.5 break-all text-sm font-medium text-[#263b3b]">
                      {user.email || "Not available"}
                    </p>
                  </div>
                </div>

                {/* PHONE */}
                <div className="flex min-w-0 items-center gap-3 rounded-xl bg-[#f6f9f9] p-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#e3f5ef] text-[#07876c]">
                    <Phone size={17} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[#91a0a2]">
                      Phone Number
                    </p>

                    <p className="mt-0.5 text-sm font-medium text-[#263b3b]">
                      {user.number || "Not available"}
                    </p>
                  </div>
                </div>

                {/* AGE */}
                <div className="flex min-w-0 items-center gap-3 rounded-xl bg-[#f6f9f9] p-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#e3f5ef] text-[#07876c]">
                    <Cake size={17} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[#91a0a2]">
                      Age
                    </p>

                    <p className="mt-0.5 text-sm font-medium text-[#263b3b]">
                      {user.age ? `${user.age} Years` : "Not available"}
                    </p>
                  </div>
                </div>
              </div>

              {/* EDIT BUTTON */}
              <div className="mt-4 lg:mt-auto lg:pt-5">
                <button
                  type="button"
                  onClick={() => navigate("/profile/update")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087e70] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#06675c] active:scale-[0.98]"
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT CONTACTS PANEL */}
        <section className="flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e0e8e8] bg-white shadow-sm lg:min-h-0">
          {/* CONTACTS HEADER */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#edf1f1] px-3 py-3 sm:px-5 sm:py-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e5f6ef] text-[#07876c] sm:size-11">
                <Users size={21} />
              </div>

              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#172b2b] sm:text-xl">
                  My Contacts
                </h2>

                <p className="mt-0.5 text-[10px] text-[#829194] sm:text-xs">
                  Connect and chat with people
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#ccefe1] bg-[#edfaf4] px-2.5 py-2 sm:gap-2 sm:px-3">
              <MessageCircle size={14} className="text-[#07876c]" />

              <span className="text-[11px] font-semibold text-[#07876c] sm:text-xs">
                {usersData.length}
                <span className="hidden sm:inline"> Contacts</span>
              </span>
            </div>
          </div>

          {/* CONTACT LIST */}
          <div className="min-h-0 flex-1 p-3 sm:p-4 lg:overflow-y-auto lg:p-5 whatsapp-scroll">
            {usersData.length === 0 ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#e9f7f1] text-[#07876c]">
                  <Users size={30} />
                </div>

                <h3 className="text-base font-semibold text-[#263b3b]">
                  No Contacts Found
                </h3>

                <p className="mt-1 text-sm text-[#829194]">
                  Your contacts will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-2 2xl:grid-cols-3">
                {usersData.map((contact) => (
                  <Link
                    to={`/?userId=${contact._id}`}
                    key={contact._id}
                    className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#e9eeee] bg-white p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#a9dfcb] hover:bg-[#fbfefd] hover:shadow-md sm:p-4"
                  >
                    {/* CONTACT IMAGE */}
                    {!contact.image ? (
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e5f1ed] text-lg font-bold text-[#087e70] transition group-hover:bg-[#d8f2e7] sm:size-12">
                        {contact.name?.charAt(0).toUpperCase()}
                      </div>
                    ) : (
                      <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-[#e5f1ed] sm:size-12">
                        <img
                          src={getMediaUrl(contact.image)}
                          alt={contact.name}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}

                    {/* CONTACT INFO */}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-[#263b3b] transition group-hover:text-[#07876c]">
                        {contact.name}
                      </h3>

                      <p className="mt-1 truncate text-xs text-[#829194]">
                        {contact.email}
                      </p>

                      <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs text-[#718183]">
                        <Phone size={12} className="shrink-0" />

                        <span className="truncate">
                          {contact.number || "No phone number"}
                        </span>
                      </div>
                    </div>

                    {/* CHAT ARROW */}
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f0f5f3] text-[#8a9b97] transition group-hover:bg-[#087e70] group-hover:text-white">
                      <ArrowUpRight size={16} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
