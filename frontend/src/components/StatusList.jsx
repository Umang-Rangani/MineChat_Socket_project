import React, { useEffect, useRef, useState } from "react";
import { axiosInstance } from "../config/axiosConfig";
import { useUser } from "../context/userProvider";
import Loading from "./Loading";
import {
  Plus,
  Image,
  Type,
  ArrowLeft,
  X,
  Send,
  ArrowRight,
  Trash2,
  MessageCircle,
  CircleDashed,
  Clock3,
  Palette,
  Upload,
} from "lucide-react";
import { deleteFile, uploadFile } from "../utils/uploadFile";

export default function StatusList() {
  const { user } = useUser();

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

  const [usersData, setUsersData] = useState([]);
  const [statusDataList, setStatusDataList] = useState([]);
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [currentStatusIndex, setCurrentStatusIndex] = useState(0);

  const [statusView, setStatusView] = useState("home");
  const [statusType, setStatusType] = useState(null);

  const [statusData, setStatusData] = useState({
    content: "",
    description: "",
    backgroundColor: "#00a884",
    textColor: "#ffffff",
  });

  const fileInputRef = useRef(null);
  const [pimage, setPimage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  const showMobilePanel =
    selectedStatuses.length > 0 || statusView === "create";

  const getMediaUrl = (url) => {
    if (!url) return "";

    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }

    return `${BACKEND_URL}${url}`;
  };

  // GET USERS WITH ACTIVE STATUS
  const getUsersData = async () => {
    try {
      const res = await axiosInstance.get("/status/users");
      setUsersData(res.data);
    } catch (error) {
      console.log("Status Users Error:", error);
    }
  };

  // MARK STATUS AS SEEN
  const markStatusAsSeen = async (statusId) => {
    try {
      await axiosInstance.post(`/status/${statusId}/view`);
      await getUsersData();
    } catch (error) {
      console.log(
        "Mark Status Seen Error:",
        error.response?.data || error.message,
      );
    }
  };

  // GET STATUS
  const getStatusData = async () => {
    try {
      const res = await axiosInstance.get("/status");
      setStatusDataList(res.data);
    } catch (error) {
      console.log("Status Error:", error);
    }
  };

  // LOAD DATA
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      await Promise.all([getUsersData(), getStatusData()]);

      setLoading(false);
    };

    loadData();
  }, []);

  // PREVIEW URL CLEANUP
  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const getLoginUserStatus = (userId) =>
    statusDataList.filter((status) => status.userId?._id === userId);

  const getUserStatus = (userId) =>
    statusDataList.filter((status) => status.userId?._id === userId);

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  // OPEN CREATE
  const handleOpenCreate = () => {
    setStatusView("create");
    setStatusType(null);
    setPimage(null);
    setPreview(null);

    setStatusData({
      content: "",
      description: "",
      backgroundColor: "#00a884",
      textColor: "#ffffff",
    });
  };

  // CLOSE CREATE
  const handleCloseCreate = () => {
    setStatusView("home");
    setStatusType(null);
    setPimage(null);
    setPreview(null);

    setStatusData({
      content: "",
      description: "",
      backgroundColor: "#00a884",
      textColor: "#ffffff",
    });
  };

  // SELECT IMAGE / VIDEO
  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      alert("Please select a valid image or video");
      e.target.value = "";
      return;
    }

    setPimage(file);
    setPreview(URL.createObjectURL(file));
  };

  // TEXT INPUT
  const handleChange = (e) => {
    const { name, value } = e.target;

    setStatusData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // PUBLISH STATUS
  const handlePublish = async () => {
    if (publishing) return;

    try {
      if (statusType === "text") {
        if (!statusData.content.trim()) {
          alert("Please write something");
          return;
        }

        setPublishing(true);

        const data = {
          type: "text",
          content: statusData.content,
          description: statusData.description,
          textColor: statusData.textColor,
          backgroundColor: statusData.backgroundColor,
        };

        await axiosInstance.post("/status", data);
        await getStatusData();
        handleCloseCreate();
        return;
      }

      if (statusType === "media") {
        if (!pimage) {
          alert("Please select an image or video");
          return;
        }

        setPublishing(true);

        const type = pimage.type.startsWith("video/") ? "video" : "image";
        const filePath = await uploadFile(pimage.name, pimage, "status");

        const data = {
          type,
          content: filePath,
          description: statusData.description,
        };

        await axiosInstance.post("/status", data);
        await getStatusData();
        handleCloseCreate();
      }
    } catch (error) {
      console.error("Status Publish Error:", error);
      console.error("API Response:", error.response?.data);
      console.error("API Status:", error.response?.status);

      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message;

      alert(message || "Unable to publish status");
    } finally {
      setPublishing(false);
    }
  };

  // DELETE STATUS
  const handleDeleteStatus = async () => {
    const currentStatus = selectedStatuses[currentStatusIndex];
    if (!currentStatus?._id) return;

    try {
      await axiosInstance.delete(`/status/${currentStatus._id}`);

      if (currentStatus.type === "image" || currentStatus.type === "video") {
        await deleteFile(currentStatus.content);
      }

      setStatusDataList((prev) =>
        prev.filter((status) => status._id !== currentStatus._id),
      );

      const updatedStatuses = selectedStatuses.filter(
        (status) => status._id !== currentStatus._id,
      );

      if (updatedStatuses.length === 0) {
        setSelectedStatuses([]);
        setCurrentStatusIndex(0);
        return;
      }

      setSelectedStatuses(updatedStatuses);
      setCurrentStatusIndex((prev) =>
        prev >= updatedStatuses.length ? updatedStatuses.length - 1 : prev,
      );
    } catch (error) {
      console.log(
        "Delete Status Error:",
        error.response?.data || error.message,
      );
    }
  };

  // CLOSE VIEWER
  const handleCloseViewer = () => {
    setSelectedStatuses([]);
    setCurrentStatusIndex(0);
  };

  // COMMON LOADING COMPONENT
  if (loading) {
    return (
      <Loading
        text="Loading statuses..."
        subText="Getting your latest status updates"
      />
    );
  }

  const currentStatus = selectedStatuses[currentStatusIndex];
  const myStatuses = getLoginUserStatus(user?._id);

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-[#f0f2f5]">
      {/* LEFT SIDEBAR */}
      <aside
        className={`${
          showMobilePanel ? "hidden" : "flex"
        } h-full min-h-0 w-full shrink-0 flex-col border-r border-[#e9edef] bg-white md:flex md:w-85 lg:w-[370px]`}
      >
        {/* HEADER */}
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-[#e9edef] px-5 sm:px-6">
          <div>
            <h1 className="text-[23px] font-bold tracking-tight text-[#111b21]">
              Status
            </h1>
            <p className="mt-0.5 text-xs text-[#8696a0]">Share your moments</p>
          </div>

          <button
            onClick={handleOpenCreate}
            title="Create status"
            className="flex size-10 items-center justify-center rounded-full bg-[#00a884] text-white shadow-sm transition hover:scale-105 hover:bg-[#008f72]"
          >
            <Plus size={22} />
          </button>
        </div>

        {/* MY STATUS */}
        <div className="px-4 pt-5">
          <p className="mb-3 px-2 text-[11px] font-bold uppercase tracking-[1.2px] text-[#8696a0]">
            My status
          </p>

          <div
            onClick={() => {
              if (myStatuses.length > 0) {
                setSelectedStatuses(myStatuses);
                setCurrentStatusIndex(0);
              } else {
                handleOpenCreate();
              }
            }}
            className="group flex cursor-pointer items-center gap-3 rounded-xl p-3 transition hover:bg-[#f5f7f8]"
          >
            <div className="relative shrink-0">
              <div
                className={`size-[58px] rounded-full p-[3px] ${
                  myStatuses.length > 0
                    ? "bg-linear-to-tr from-[#00a884] via-[#25d366] to-[#62d9a9]"
                    : "bg-[#e9edef]"
                }`}
              >
                {user?.image ? (
                  <img
                    src={getMediaUrl(user.image)}
                    alt={user.name}
                    className="size-full rounded-full border-[3px] border-white object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center rounded-full border-[3px] border-white bg-[#d9fdd3] text-xl font-bold text-[#008f72]">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {myStatuses.length === 0 && (
                <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-white bg-[#00a884] text-white">
                  <Plus size={14} />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-[#111b21]">
                My status
              </p>
              <p className="mt-1 truncate text-[13px] text-[#667781]">
                {myStatuses.length > 0
                  ? `Today at ${formatTime(myStatuses[myStatuses.length - 1].createdAt)}`
                  : "Click to add status update"}
              </p>
            </div>

            {myStatuses.length > 0 && (
              <span className="rounded-full bg-[#e7fcef] px-2.5 py-1 text-[10px] font-semibold text-[#008f72]">
                {myStatuses.length} updates
              </span>
            )}
          </div>
        </div>

        {/* RECENT UPDATES */}
        <div className="mt-5 flex shrink-0 items-center justify-between px-6 pb-3">
          <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#8696a0]">
            Recent updates
          </p>
          <span className="text-xs text-[#8696a0]">
            {usersData.filter((item) => item._id !== user?._id).length} updates
          </span>
        </div>

        {/* USERS LIST */}
        <div className="whatsapp-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {usersData.filter((item) => item._id !== user?._id).length > 0 ? (
            usersData
              .filter((item) => item._id !== user?._id)
              .map((item) => {
                const userStatuses = getUserStatus(item._id);

                return (
                  <div
                    key={item._id}
                    onClick={() => {
                      if (userStatuses.length > 0) {
                        setSelectedStatuses(userStatuses);
                        setCurrentStatusIndex(0);
                        markStatusAsSeen(userStatuses[0]._id);
                      }
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#f0f7f4]"
                  >
                    <div
                      className={`size-[58px] shrink-0 rounded-full p-[3px] ${
                        item.hasUnseenStatus
                          ? "bg-gradient-to-tr from-[#00a884] via-[#25d366] to-[#62d9a9]"
                          : "bg-[#c5c9cc]"
                      }`}
                    >
                      {item.image ? (
                        <img
                          src={getMediaUrl(item.image)}
                          alt={item.name}
                          className="size-full rounded-full border-[3px] border-white object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center rounded-full border-[3px] border-white bg-[#dfe5e7] text-lg font-semibold text-[#54656f]">
                          {item.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#111b21]">
                        {item.name}
                      </p>

                      <p className="mt-1 truncate text-[12px] text-[#667781]">
                        Today at{" "}
                        {formatTime(
                          userStatuses[userStatuses.length - 1].createdAt,
                        )}
                      </p>
                    </div>

                    <span className="size-2 rounded-full bg-[#00a884]" />
                  </div>
                );
              })
          ) : (
            <div className="px-5 py-10 text-center text-sm text-[#8696a0]">
              No recent status updates
            </div>
          )}
        </div>

        {/* SIDEBAR FOOTER */}
        <div className="flex shrink-0 items-center justify-center gap-2 border-t border-[#e9edef] px-4 py-3 text-[11px] text-[#8696a0]">
          <CircleDashed size={14} className="text-[#00a884]" />
          Status updates disappear after 24 hours
        </div>
      </aside>

      {/* RIGHT CONTENT */}
      <section
        className={`${
          showMobilePanel ? "flex" : "hidden"
        } min-h-0 min-w-0 flex-1 flex-col bg-[#f5f7f8] md:flex`}
      >
        {/* HOME VIEW */}
        {selectedStatuses.length === 0 && statusView === "home" && (
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#111b21] px-5">
            <div className="absolute -left-28 -top-28 size-80 rounded-full bg-[#00a884]/10 blur-3xl" />
            <div className="absolute -bottom-32 -right-20 size-96 rounded-full bg-[#00a884]/10 blur-3xl" />

            <div className="relative z-10 w-full max-w-md text-center">
              <div className="mx-auto mb-7 flex size-24 items-center justify-center rounded-full border border-[#34434b] bg-[#202c33] shadow-xl">
                <CircleDashed
                  size={48}
                  strokeWidth={1.3}
                  className="text-[#00a884]"
                />
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[#e9edef] sm:text-3xl">
                Share your moments
              </h2>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#8696a0]">
                Share photos, videos and text with your contacts. Your status
                disappears after 24 hours.
              </p>

              <button
                onClick={handleOpenCreate}
                className="mx-auto mt-7 flex h-11 items-center gap-2 rounded-full bg-[#00a884] px-6 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#008f72]"
              >
                <Plus size={18} />
                Create status
              </button>

              <div className="mt-8 flex items-center justify-center gap-2 text-xs text-[#667781]">
                <MessageCircle size={15} className="text-[#00a884]" />
                Your status is private
              </div>
            </div>
          </div>
        )}

        {/* CREATE STATUS */}
        {selectedStatuses.length === 0 && statusView === "create" && (
          <div className="flex min-h-0 flex-1 flex-col bg-[#f5f7f8]">
            {/* CREATE HEADER */}
            <div className="flex h-17 shrink-0 items-center justify-between border-b border-[#263840] bg-[#111b21] px-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleCloseCreate}
                  className="flex size-9 items-center justify-center rounded-full text-[#d1d7db] transition hover:bg-[#2a3942]"
                >
                  <ArrowLeft size={21} />
                </button>

                <div>
                  <h2 className="text-[15px] font-semibold sm:text-base">
                    Create status
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#8696a0]">
                    Share with your contacts
                  </p>
                </div>
              </div>

              <button
                onClick={handleCloseCreate}
                className="flex size-9 items-center justify-center rounded-full text-[#8696a0] transition hover:bg-[#2a3942] hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {/* CREATE BODY */}
            <div className="whatsapp-scroll min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-7">
              {/* SELECT TYPE */}
              {!statusType && (
                <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center">
                  <div className="mb-7 text-center">
                    <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#d9fdd3]">
                      <Plus size={27} className="text-[#008f72]" />
                    </div>

                    <h3 className="text-xl font-bold text-[#111b21] sm:text-2xl">
                      What would you like to share?
                    </h3>
                    <p className="mt-2 text-sm text-[#667781]">
                      Choose a format for your new status
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <button
                      onClick={() => {
                        setStatusType("media");
                        setTimeout(() => fileInputRef.current?.click(), 0);
                      }}
                      className="group flex min-h-48 flex-col items-center justify-center rounded-2xl border border-[#e0e6e9] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#00a884] hover:shadow-lg sm:min-h-56"
                    >
                      <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#e7fcef] transition group-hover:bg-[#d9fdd3]">
                        <Image size={31} className="text-[#00a884]" />
                      </div>
                      <h4 className="font-bold text-[#111b21]">
                        Photos & Videos
                      </h4>
                      <p className="mt-2 text-center text-xs text-[#8696a0]">
                        Share your favourite moments
                      </p>
                      <span className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#00a884]">
                        Select media <ArrowRight size={14} />
                      </span>
                    </button>

                    <button
                      onClick={() => setStatusType("text")}
                      className="group flex min-h-48 flex-col items-center justify-center rounded-2xl border border-[#e0e6e9] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#00a884] hover:shadow-lg sm:min-h-56"
                    >
                      <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#e7fcef] transition group-hover:bg-[#d9fdd3]">
                        <Type size={31} className="text-[#00a884]" />
                      </div>
                      <h4 className="font-bold text-[#111b21]">Text Status</h4>
                      <p className="mt-2 text-center text-xs text-[#8696a0]">
                        Share your thoughts and feelings
                      </p>
                      <span className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#00a884]">
                        Write something <ArrowRight size={14} />
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* TEXT STATUS */}
              {statusType === "text" && (
                <div className="mx-auto flex min-h-full w-full max-w-2xl items-center justify-center py-3">
                  <div
                    className="w-full overflow-hidden rounded-2xl shadow-lg"
                    style={{ backgroundColor: statusData.backgroundColor }}
                  >
                    <div className="flex items-center justify-between border-b border-white/20 bg-black/10 px-4 py-3 sm:px-5">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-white/20">
                          <Type size={18} className="text-white" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            Text status
                          </h3>
                          <p className="text-[11px] text-white/70">
                            Create something beautiful
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <label
                          title="Background color"
                          className="relative flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-white/70 bg-white/20"
                        >
                          <Palette size={16} className="text-white" />
                          <input
                            type="color"
                            value={statusData.backgroundColor}
                            onChange={(e) =>
                              setStatusData((prev) => ({
                                ...prev,
                                backgroundColor: e.target.value,
                              }))
                            }
                            className="absolute inset-0 size-full cursor-pointer opacity-0"
                          />
                        </label>

                        <label
                          title="Text color"
                          className="relative flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-white/70 bg-white"
                        >
                          <span
                            className="size-4 rounded-full"
                            style={{ backgroundColor: statusData.textColor }}
                          />
                          <input
                            type="color"
                            value={statusData.textColor}
                            onChange={(e) =>
                              setStatusData((prev) => ({
                                ...prev,
                                textColor: e.target.value,
                              }))
                            }
                            className="absolute inset-0 size-full cursor-pointer opacity-0"
                          />
                        </label>

                        <button
                          onClick={() => setStatusType(null)}
                          className="ml-1 flex size-8 items-center justify-center rounded-full text-white/80 hover:bg-white/15"
                        >
                          <ArrowLeft size={19} />
                        </button>
                      </div>
                    </div>

                    <div
                      className="flex min-h-95 flex-col justify-center p-4 sm:min-h-110 sm:p-8"
                      style={{ color: statusData.textColor }}
                    >
                      <textarea
                        name="content"
                        value={statusData.content}
                        onChange={handleChange}
                        placeholder="What's on your mind?"
                        style={{
                          color: statusData.textColor,
                          caretColor: statusData.textColor,
                        }}
                        className="min-h-48 w-full resize-none border-none bg-transparent p-3 text-center text-3xl font-semibold leading-tight outline-none placeholder:opacity-50 focus:ring-0 sm:min-h-56 sm:text-4xl"
                      />

                      <input
                        name="description"
                        value={statusData.description}
                        onChange={handleChange}
                        placeholder="Add a description..."
                        style={{
                          color: statusData.textColor,
                          caretColor: statusData.textColor,
                        }}
                        className="mt-2 h-12 w-full border-none bg-transparent px-3 text-center text-sm outline-none placeholder:opacity-50 focus:ring-0"
                      />

                      <button
                        onClick={handlePublish}
                        disabled={publishing}
                        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-black/20 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-black/30 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Send size={17} />
                        {publishing ? "Publishing..." : "Publish Status"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* MEDIA STATUS */}
              {statusType === "media" && (
                <div className="mx-auto flex min-h-full w-full max-w-3xl items-center justify-center py-3">
                  <div className="w-full overflow-hidden rounded-2xl border border-[#e0e6e9] bg-white shadow-md">
                    {/* HEADER */}
                    <div className="flex h-14 items-center justify-between border-b border-[#e9edef] bg-white px-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            setStatusType(null);
                            setPimage(null);
                            setPreview(null);
                          }}
                          className="flex size-9 items-center justify-center rounded-full text-[#54656f] transition hover:bg-[#f0f2f5]"
                        >
                          <ArrowLeft size={20} />
                        </button>

                        <div>
                          <h3 className="text-sm font-semibold text-[#111b21]">
                            Media status
                          </h3>
                          <p className="text-[10px] text-[#8696a0]">
                            Add a photo or video
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setStatusType(null);
                          setPimage(null);
                          setPreview(null);
                        }}
                        className="flex size-8 items-center justify-center rounded-full text-[#8696a0] transition hover:bg-[#f0f2f5] hover:text-[#111b21]"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    {/* BODY */}
                    <div className="grid grid-cols-1 lg:grid-cols-2">
                      {/* MEDIA PREVIEW */}
                      <div className="flex min-h-57.5 items-center justify-center bg-[#111b21] p-3 sm:min-h-[280px] lg:min-h-[370px]">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*,video/*"
                          onChange={handleImage}
                          className="hidden"
                        />

                        {preview ? (
                          <div className="relative flex min-h-[210px] w-full items-center justify-center overflow-hidden rounded-xl sm:min-h-[250px] lg:min-h-85">
                            {pimage?.type?.startsWith("video/") ? (
                              <video
                                src={preview}
                                controls
                                className="max-h-85 max-w-full rounded-lg object-contain"
                              />
                            ) : (
                              <img
                                src={preview}
                                alt="Status preview"
                                className="max-h-85 max-w-full rounded-lg object-contain"
                              />
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setPimage(null);
                                setPreview(null);

                                if (fileInputRef.current) {
                                  fileInputRef.current.value = "";
                                }
                              }}
                              className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                            >
                              <X size={17} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="group flex min-h-[210px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#52616a] bg-[#18252b] transition hover:border-[#00a884] hover:bg-[#202c33] sm:min-h-[250px]"
                          >
                            <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-[#2a3942] transition group-hover:bg-[#d9fdd3]">
                              <Upload
                                size={27}
                                className="text-[#8696a0] transition group-hover:text-[#00a884]"
                              />
                            </div>

                            <p className="text-sm font-semibold text-[#e9edef]">
                              Select photo or video
                            </p>

                            <p className="mt-1.5 text-xs text-[#8696a0]">
                              Click here to browse files
                            </p>
                          </button>
                        )}
                      </div>

                      {/* MEDIA DETAILS */}
                      <div className="flex min-h-[280px] flex-col p-4 sm:p-5 lg:min-h-[370px]">
                        <div className="mb-4 flex items-center gap-3">
                          <div className="flex size-9 items-center justify-center rounded-xl bg-[#e7fcef]">
                            <MessageCircle
                              size={18}
                              className="text-[#00a884]"
                            />
                          </div>

                          <div>
                            <h4 className="text-sm font-bold text-[#111b21]">
                              Status details
                            </h4>

                            <p className="mt-0.5 text-[11px] text-[#8696a0]">
                              Add a caption to your status
                            </p>
                          </div>
                        </div>

                        <label className="mb-2 text-xs font-semibold text-[#54656f]">
                          Description
                        </label>

                        <textarea
                          name="description"
                          value={statusData.description}
                          onChange={handleChange}
                          placeholder="Write a caption..."
                          rows={3}
                          className="min-h-24 w-full resize-none rounded-xl border border-[#d1d7db] bg-[#f7f9fa] p-3 text-sm text-[#111b21] outline-none transition placeholder:text-[#8696a0] focus:border-[#00a884] focus:bg-white focus:ring-2 focus:ring-[#00a884]/10"
                        />

                        <div className="mt-4 rounded-xl border border-[#b7ead9] bg-[#e7fcef] p-3">
                          <div className="flex gap-3">
                            <Clock3
                              size={17}
                              className="mt-0.5 shrink-0 text-[#00a884]"
                            />

                            <div>
                              <p className="text-xs font-bold text-[#111b21]">
                                Visible for 24 hours
                              </p>

                              <p className="mt-1 text-[11px] leading-4 text-[#667781]">
                                Your photo or video status will automatically
                                disappear after 24 hours.
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-4">
                          <button
                            type="button"
                            onClick={handlePublish}
                            disabled={publishing || !pimage}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#00a884] text-sm font-bold text-white shadow-sm transition hover:bg-[#008f72] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Send size={17} />
                            {publishing ? "Publishing..." : "Publish Status"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STATUS VIEWER */}
        {selectedStatuses.length > 0 && currentStatus && (
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#0b141a]">
            {/* VIEWER TOP BAR */}
            <div className="absolute left-0 right-0 top-0 z-20 bg-linear-b from-black/80 to-transparent px-3 pb-8 pt-3 sm:px-6 sm:pt-5">
              <div className="mb-4 flex gap-1">
                {selectedStatuses.map((status, index) => (
                  <div
                    key={status._id}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    <div
                      className={`h-full rounded-full ${
                        index <= currentStatusIndex
                          ? "bg-white"
                          : "bg-transparent"
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-white">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    onClick={handleCloseViewer}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-white/15 md:hidden"
                  >
                    <ArrowLeft size={21} />
                  </button>

                  {currentStatus.userId?.image ? (
                    <img
                      src={getMediaUrl(currentStatus.userId.image)}
                      alt={currentStatus.userId.name}
                      className="size-10 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#2a3942] font-semibold">
                      {currentStatus.userId?.name?.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {currentStatus.userId?.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-white/70">
                      {formatTime(currentStatus.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {currentStatus.userId?._id === user?._id && (
                    <button
                      onClick={handleDeleteStatus}
                      title="Delete status"
                      className="flex size-9 items-center justify-center rounded-full transition hover:bg-white/15"
                    >
                      <Trash2 size={19} />
                    </button>
                  )}

                  <button
                    onClick={handleCloseViewer}
                    title="Close status"
                    className="hidden size-9 items-center justify-center rounded-full transition hover:bg-white/15 md:flex"
                  >
                    <X size={21} />
                  </button>
                </div>
              </div>
            </div>

            {/* STATUS CONTENT */}
            <div className="flex h-full w-full items-center justify-center px-2 pb-3 pt-24 sm:px-10 sm:pb-6 sm:pt-28">
              {currentStatus.type === "text" && (
                <div
                  className="flex h-full max-h-[680px] w-full max-w-[430px] items-center justify-center overflow-hidden rounded-xl px-5 text-center shadow-2xl sm:rounded-2xl sm:px-10"
                  style={{
                    backgroundColor: currentStatus.backgroundColor || "#000000",
                    color: currentStatus.textColor || "#ffffff",
                  }}
                >
                  <div className="max-h-full overflow-y-auto">
                    <p className="wrap-break-words text-3xl font-semibold leading-snug sm:text-4xl">
                      {currentStatus.content}
                    </p>

                    {currentStatus.description && (
                      <p className="mt-5 wrap-break-words text-sm opacity-75 sm:text-base">
                        {currentStatus.description}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {currentStatus.type === "image" && (
                <div className="relative flex h-full max-h-[680px] w-full max-w-[430px] items-center justify-center">
                  <img
                    src={getMediaUrl(currentStatus.content)}
                    alt="Status"
                    onError={(e) => {
                      console.log("Status Image URL:", e.currentTarget.src);
                      console.log("Status Content:", currentStatus.content);
                      console.log("Backend URL:", BACKEND_URL);
                    }}
                    onLoad={() => {
                      console.log("Status image loaded successfully");
                    }}
                    className="max-h-full max-w-full rounded-xl object-contain"
                  />

                  {currentStatus.description && (
                    <div className="absolute bottom-3 left-2 right-2 rounded-xl bg-black/60 px-4 py-3 text-center text-sm text-white backdrop-blur-sm sm:bottom-5 sm:left-4 sm:right-4">
                      {currentStatus.description}
                    </div>
                  )}
                </div>
              )}

              {currentStatus.type === "video" && (
                <div className="relative flex h-full max-h-[680px] w-full max-w-[430px] items-center justify-center">
                  <video
                    src={getMediaUrl(currentStatus.content)}
                    controls
                    autoPlay
                    loop
                    playsInline
                    className="max-h-full max-w-full rounded-xl object-contain"
                  />

                  {currentStatus.description && (
                    <div className="absolute bottom-3 left-2 right-2 rounded-xl bg-black/40 px-4 py-3 text-center text-sm text-white backdrop-blur-sm sm:bottom-5 sm:left-4 sm:right-4">
                      {currentStatus.description}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* PREVIOUS */}
            {currentStatusIndex > 0 && (
              <button
                onClick={() => {
                  const nextIndex = currentStatusIndex - 1;
                  setCurrentStatusIndex(nextIndex);
                  markStatusAsSeen(selectedStatuses[nextIndex]._id);
                }}
                className="absolute left-2 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-black/70 sm:left-5 sm:size-12"
              >
                <ArrowLeft size={22} />
              </button>
            )}

            {/* NEXT */}
            {currentStatusIndex < selectedStatuses.length - 1 && (
              <button
                onClick={() => {
                  const nextIndex = currentStatusIndex + 1;
                  setCurrentStatusIndex(nextIndex);
                  markStatusAsSeen(selectedStatuses[nextIndex]._id);
                }}
                className="absolute right-2 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-black/70 sm:right-5 sm:size-12"
              >
                <ArrowRight size={22} />
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
