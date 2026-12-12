import React, { useEffect, useRef, useState } from "react";
import { axiosInstance } from "../config/axiosConfig";
import {
  Search,
  X,
  Smile,
  Paperclip,
  Mic,
  Send,
  CheckCheck,
  ArrowLeft,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { useUser } from "../context/userProvider";
import { io } from "socket.io-client";
import { useSearchParams } from "react-router-dom";
import { uploadFile } from "../utils/uploadFile";
import Loading from "./Loading";
import DeleteMessageDialog from "./DeleteMessageDialog";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

// ! socket
const socket = io(BACKEND_URL, {
  withCredentials: true,
});

export default function UserList() {
  const { user } = useUser();
  const [isMediaSending, setIsMediaSending] = useState(false);

  const [usersData, setUsersData] = useState([]);
  const [search, setSearch] = useState("");

  const [messages, setMessages] = useState([]);
  const [openMessageMenu, setOpenMessageMenu] = useState(null);

  const emojiRef = useRef(null);

  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    message: null,
    type: null,
  });

  const [showEmoji, setShowEmoji] = useState(false);

  // ! IMAGE / VIDEO
  const fileInputRef = useRef(null);
  const [pimage, setPimage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewType, setPreviewType] = useState(null);

  const [message, setMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);

  // ! VOICE MESSAGE
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingTimerRef = useRef(null);

  const [audioPreview, setAudioPreview] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState("");
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);

  const cancelRecordingRef = useRef(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // ! CHAT USER
  const [searchParams, setSearchParams] = useSearchParams();
  const chatUserId = searchParams.get("userId");

  // ! SHIMMER
  const [shimmer, setShimmer] = useState(false);

  // ! SCROLL
  const chatEndRef = useRef(null);

  // ! USERS LOGIC
  const getUsersData = async () => {
    try {
      setShimmer(true);
      const res = await axiosInstance.get("/users");
      setUsersData(res.data);
      setShimmer(false);
    } catch (error) {
      console.log(error);
      setShimmer(false);
    }
  };

  // ! REAL-TIME LAST MESSAGE UPDATE
  const updateLastMessage = (data, shouldIncrementUnread = false) => {
    const chatPartnerId =
      String(data.sender) === String(user?._id)
        ? String(data.receiver)
        : String(data.sender);

    setUsersData((prev) => {
      const updatedUsers = prev.map((u) => {
        if (String(u._id) !== chatPartnerId) return u;

        const oldTime = u.lastMessage?.createdAt
          ? new Date(u.lastMessage.createdAt).getTime()
          : 0;

        const newTime = new Date(data.createdAt).getTime();

        return {
          ...u,
          lastMessage: newTime >= oldTime ? data : u.lastMessage,
          unreadCount: shouldIncrementUnread
            ? (u.unreadCount || 0) + 1
            : u.unreadCount || 0,
        };
      });

      return updatedUsers.sort((a, b) => {
        const timeA = a.lastMessage?.createdAt
          ? new Date(a.lastMessage.createdAt).getTime()
          : 0;

        const timeB = b.lastMessage?.createdAt
          ? new Date(b.lastMessage.createdAt).getTime()
          : 0;

        return timeB - timeA;
      });
    });
  };

  useEffect(() => {
    getUsersData();
  }, []);

  // ! SEARCH USERS
  const filteredUsers = usersData.filter((user) =>
    user.name.toLowerCase().includes(search.toLowerCase()),
  );

  // ! CHAT SOCKET LOGIC
  useEffect(() => {
    if (!user?._id) return;

    const handleMessagesSeen = ({ readerId, senderId }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          String(msg.sender) === String(senderId) &&
          String(msg.receiver) === String(readerId)
            ? { ...msg, seen: true }
            : msg,
        ),
      );

      setUsersData((prev) =>
        prev.map((u) =>
          String(u._id) === String(senderId) ? { ...u, unreadCount: 0 } : u,
        ),
      );
    };

    // DELETE MESSAGE FOR ME
    const handleMessageDeletedForMe = ({ messageId }) => {
      setMessages((prev) =>
        prev.filter((msg) => String(msg._id) !== String(messageId)),
      );
      setOpenMessageMenu(null);
    };

    // DELETE MESSAGE FOR EVERYONE
    const handleMessageDeletedForEveryone = ({ messageId }) => {
      setMessages((prev) =>
        prev.filter((msg) => String(msg._id) !== String(messageId)),
      );
      setOpenMessageMenu(null);
    };

    // RECEIVE MESSAGE
    const receiveMessage = (data) => {
      setMessages((prev) => {
        if (prev.some((msg) => msg._id === data._id)) {
          return prev;
        }

        return [...prev, data];
      });

      const isIncoming = String(data.sender) !== String(user._id);
      const isCurrentChat = String(data.sender) === String(chatUserId);

      updateLastMessage(data, isIncoming && !isCurrentChat);

      if (isIncoming && isCurrentChat) {
        socket.emit("markMessagesSeen", {
          readerId: user._id,
          senderId: data.sender,
        });
      }
    };

    const handleOnlineUsers = ({ users }) => {
      setOnlineUsers(users);
    };

    const handleUserOnline = ({ userId }) => {
      setOnlineUsers((prev) =>
        prev.includes(userId) ? prev : [...prev, userId],
      );
    };

    const handleUserOffline = ({ userId, lastSeen }) => {
      setOnlineUsers((prev) => prev.filter((id) => id !== userId));

      setUsersData((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, lastSeen } : u)),
      );
    };

    socket.on("messagesSeen", handleMessagesSeen);
    socket.on("privateMessage", receiveMessage);
    socket.on("onlineUsers", handleOnlineUsers);
    socket.on("userOnline", handleUserOnline);
    socket.on("userOffline", handleUserOffline);

    socket.on("messageDeletedForMe", handleMessageDeletedForMe);
    socket.on("messageDeletedForEveryone", handleMessageDeletedForEveryone);

    socket.emit("joinChat", user._id);

    return () => {
      socket.off("messagesSeen", handleMessagesSeen);
      socket.off("privateMessage", receiveMessage);
      socket.off("onlineUsers", handleOnlineUsers);
      socket.off("userOnline", handleUserOnline);
      socket.off("userOffline", handleUserOffline);

      socket.off("messageDeletedForMe", handleMessageDeletedForMe);
      socket.off("messageDeletedForEveryone", handleMessageDeletedForEveryone);
    };
  }, [user?._id, chatUserId]);

  // ! GET CHAT MESSAGES
  useEffect(() => {
    if (!chatUserId || !user?._id) return;

    const getMessages = async () => {
      try {
        const res = await axiosInstance.get(
          `/message/${user._id}/${chatUserId}`,
        );

        setMessages((prev) => {
          const allMessages = [...res.data, ...prev];

          const uniqueMessages = Array.from(
            new Map(allMessages.map((msg) => [msg._id, msg])).values(),
          );

          return uniqueMessages.sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
          );
        });

        socket.emit("markMessagesSeen", {
          readerId: user._id,
          senderId: chatUserId,
        });
      } catch (error) {
        console.log("Get Messages Error:", error);
      }
    };

    getMessages();
  }, [chatUserId, user?._id]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) {
        setShowEmoji(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  // ! SELECT USER
  const handleClick = (userId) => {
    setUsersData((prev) =>
      prev.map((u) =>
        String(u._id) === String(userId) ? { ...u, unreadCount: 0 } : u,
      ),
    );

    setSearchParams({ userId });
    setMessage("");
    setShowEmoji(false);
  };

  // ! MOBILE BACK TO USERS
  const handleBackToUsers = () => {
    setSearchParams({});
    setShowEmoji(false);
  };

  // ! DELETE MESSAGE FOR ME
  const deleteMessageForMe = (msg) => {
    setOpenMessageMenu(null);

    setDeleteDialog({
      isOpen: true,
      message: msg,
      type: "me",
    });
  };

  // ! DELETE MESSAGE FOR EVERYONE
  const deleteMessageForEveryone = (msg) => {
    if (String(msg.sender) !== String(user?._id)) return;

    setOpenMessageMenu(null);

    setDeleteDialog({
      isOpen: true,
      message: msg,
      type: "everyone",
    });
  };

  // ! CONFIRM DELETE MESSAGE
  const handleConfirmDelete = () => {
    const { message, type } = deleteDialog;

    if (!message?._id) return;

    if (type === "me") {
      socket.emit("deleteForMe", {
        messageId: message._id,
        userId: user._id,
      });
    }

    if (type === "everyone") {
      socket.emit("deleteForEveryone", {
        messageId: message._id,
        userId: user._id,
      });
    }

    setDeleteDialog({
      isOpen: false,
      message: null,
      type: null,
    });
  };

  // ! CLOSE DELETE DIALOG
  const closeDeleteDialog = () => {
    setDeleteDialog({
      isOpen: false,
      message: null,
      type: null,
    });
  };

  // ! CURRENT CHAT MESSAGES
  const currentMessages = messages.filter((msg) => {
    return (
      (msg.sender === user?._id && msg.receiver === chatUserId) ||
      (msg.sender === chatUserId && msg.receiver === user?._id)
    );
  });

  // ! AUTO SCROLL
  const lastMessageId = currentMessages[currentMessages.length - 1]?._id;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "instant",
      block: "end",
    });
  }, [lastMessageId, chatUserId]);

  // ! SELECTED USER
  const selectedUser = usersData.find((user) => user._id === chatUserId);

  // ! START VOICE RECORDING
  const startVoiceRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        alert("Your browser does not support voice recording.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/ogg",
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      cancelRecordingRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }

        stream.getTracks().forEach((track) => track.stop());

        if (cancelRecordingRef.current) {
          audioChunksRef.current = [];
          setIsRecording(false);
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType,
        });

        if (!audioBlob.size) {
          setIsRecording(false);
          return;
        }

        const extension = recorder.mimeType.includes("ogg") ? "ogg" : "webm";

        const audioFile = new File(
          [audioBlob],
          `voice-${Date.now()}.${extension}`,
          { type: audioBlob.type },
        );

        const audioUrl = URL.createObjectURL(audioBlob);

        setAudioPreview(audioFile);
        setAudioPreviewUrl(audioUrl);
        setIsRecording(false);
      };

      setRecordingTime(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      recorder.start();
      setIsRecording(true);
    } catch (error) {
      console.log("Microphone Error:", error);
      alert("Please allow microphone permission.");
    }
  };

  const formatRecordingTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;

    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  // ! STOP VOICE RECORDING
  const stopVoiceRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  // ! CANCEL VOICE PREVIEW
  const cancelVoicePreview = () => {
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
    }

    setAudioPreview(null);
    setAudioPreviewUrl("");
  };

  // ! SEND VOICE MESSAGE
  const sendVoiceMessage = async () => {
    if (!audioPreview || !chatUserId || !user?._id) return;

    try {
      setIsUploadingAudio(true);

      const uploadedPath = await uploadFile(
        audioPreview.name,
        audioPreview,
        "chat",
      );

      socket.emit("privateMessage", {
        sender: user._id,
        receiver: chatUserId,
        content: uploadedPath,
        type: "audio",
      });

      cancelVoicePreview();
    } catch (error) {
      console.log("Voice Upload Error:", error);
      alert("Voice message upload failed.");
    } finally {
      setIsUploadingAudio(false);
    }
  };

  // ! SEND MESSAGE
  const sendMessage = async (e) => {
    e.preventDefault();

    if (!chatUserId) return;
    if (!user?._id) return;

    // IMAGE / VIDEO MESSAGE
    if (pimage) {
      try {
        const uploadedPath = await uploadFile(pimage.name, pimage, "chat");

        socket.emit("privateMessage", {
          sender: user._id,
          receiver: chatUserId,
          content: uploadedPath,
          type: previewType,
        });

        removePreview();

        return;
      } catch (error) {
        console.log("File Message Error:", error);
        return;
      }
    }

    // TEXT MESSAGE
    if (!message.trim()) return;

    socket.emit("privateMessage", {
      sender: user._id,
      receiver: chatUserId,
      content: message.trim(),
      type: "text",
    });

    setMessage("");
  };

  // ! HANDLE SEND BUTTON
  const handleSendClick = async () => {
    if (!chatUserId || !user?._id || isMediaSending) return;

    if (pimage) {
      await handlePreviewSend();
      return;
    }

    if (!message.trim()) return;

    socket.emit("privateMessage", {
      sender: user._id,
      receiver: chatUserId,
      content: message.trim(),
      type: "text",
    });

    setMessage("");
  };

  // ! FILE INPUT
  const handleImage = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setPimage(file);

    const fileUrl = URL.createObjectURL(file);
    setPreview(fileUrl);

    if (file.type.startsWith("image/")) {
      setPreviewType("image");
    } else if (file.type.startsWith("video/")) {
      setPreviewType("video");
    }

    setMessage("");
  };

  // ! PREVIEW SCROLL LOCK
  useEffect(() => {
    if (preview) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [preview]);

  // ! REMOVE MEDIA PREVIEW
  const removePreview = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setPimage(null);
    setPreview(null);
    setPreviewType(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ! HANDLE MEDIA PREVIEW SEND
  const handlePreviewSend = async () => {
    if (!pimage || !chatUserId || !user?._id) return;

    try {
      setIsMediaSending(true);

      const uploadedPath = await uploadFile(pimage.name, pimage, "chat");

      socket.emit("privateMessage", {
        sender: user._id,
        receiver: chatUserId,
        content: uploadedPath,
        type: previewType,
      });

      removePreview();
    } catch (error) {
      console.log("Image Send Error:", error);
      alert("Image upload failed.");
    } finally {
      setIsMediaSending(false);
    }
  };

  if (shimmer) {
    return (
      <Loading
        text="Loading Chats..."
        subText="Please wait while we load your conversations."
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-white">
      {/* LEFT - USERS SIDEBAR */}
      <div
        className={`${
          chatUserId ? "hidden md:flex" : "flex"
        } h-full min-h-0 w-full shrink-0 flex-col border-r border-[#d1d7db] bg-white md:w-[320px] lg:w-87.5 xl:w-95`}
      >
        {/* SIDEBAR HEADER */}
        {/* <div className="flex h-16 shrink-0 items-center justify-between bg-[#f0f2f5] px-4 sm:px-5">
          <h1 className="text-xl font-semibold text-[#111b21]">Chats</h1>
        </div> */}

        {/* SEARCH */}
        <div className="shrink-0 bg-white px-3 py-3">
          <div className="relative flex items-center">
            <Search size={18} className="absolute left-4 text-[#54656f]" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search or start a new chat"
              className="h-10 w-full rounded-lg bg-[#f0f2f5] pl-11 pr-10 text-sm text-[#111b21] outline-none placeholder:text-[#667781] focus:bg-white focus:ring-1 focus:ring-[#00a884]"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 text-[#54656f]"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* USERS LIST */}
        <div className="whatsapp-scroll min-h-0 flex-1 overflow-y-auto">
          {filteredUsers.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[#667781]">
              No users found
            </div>
          ) : (
            filteredUsers.map((user) => {
              const isUnread = (user.unreadCount || 0) > 0;

              return (
                <div
                  key={user._id}
                  onClick={() => handleClick(user._id)}
                  className={`flex h-19 cursor-pointer items-center gap-3 px-3 transition sm:px-4 ${
                    chatUserId === user._id
                      ? "bg-[#f0f2f5]"
                      : "hover:bg-[#f5f6f6]"
                  }`}
                >
                  {/* USER AVATAR */}
                  <div className="relative shrink-0">
                    {!user.image ? (
                      <div className="flex size-12 items-center justify-center rounded-full bg-[#dfe5e7] text-lg font-semibold text-[#54656f]">
                        {user.name?.charAt(0).toUpperCase()}
                      </div>
                    ) : (
                      <div className="size-12 overflow-hidden rounded-full bg-[#dfe5e7]">
                        <img
                          src={`${BACKEND_URL}${user.image}`}
                          alt={user.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    {onlineUsers.includes(user._id) && (
                      <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-white bg-[#00a884]" />
                    )}
                  </div>

                  {/* USER DETAILS */}
                  <div className="min-w-0 flex-1 border-b border-[#e9edef] py-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        className={`truncate text-[15px] ${
                          isUnread
                            ? "font-bold text-[#00a884]"
                            : "font-medium text-[#111b21]"
                        }`}
                      >
                        {user.name}
                      </h2>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`text-[10px] sm:text-[11px] ${
                            isUnread
                              ? "font-medium text-[#00a884]"
                              : "text-[#667781]"
                          }`}
                        >
                          {user.lastMessage?.createdAt
                            ? new Date(
                                user.lastMessage.createdAt,
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : ""}
                        </span>

                        {isUnread && (
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-[10px] font-semibold text-white">
                            {user.unreadCount > 99 ? "99+" : user.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>

                    <p
                      className={`mt-1 truncate text-xs sm:text-sm ${
                        isUnread
                          ? "font-medium text-[#00a884]"
                          : "text-[#667781]"
                      }`}
                    >
                      {user.lastMessage?.type === "image"
                        ? "📷 photo"
                        : user.lastMessage?.type === "video"
                          ? "🎥 video"
                          : user.lastMessage?.type === "audio"
                            ? "🎤 Voice message"
                            : user.lastMessage?.content || "No messages yet"}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT - CHAT PANEL */}
      <div
        className={`${
          chatUserId ? "flex" : "hidden md:flex"
        } relative h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#efeae2]`}
      >
        {!chatUserId ? (
          /* EMPTY CHAT */
          <div className="flex min-h-0 flex-1 items-center justify-center bg-[#f7f8fa]">
            <div className="px-4 text-center">
              <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-[#202c33]">
                <Send size={35} className="text-[#25D366]" />
              </div>

              <h2 className="text-xl font-medium text-[#41525d]">
                Select a chat
              </h2>

              <p className="mt-2 text-sm text-[#667781]">
                Select a user to start chatting
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* CHAT HEADER */}
            <div className="z-10 flex h-16 shrink-0 items-center gap-2 border-b border-[#d1d7db] bg-[#f0f2f5] px-3 sm:gap-3 sm:px-4">
              {/* MOBILE BACK BUTTON */}
              <button
                type="button"
                onClick={handleBackToUsers}
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-[#54656f] transition hover:bg-[#e2e6e9] md:hidden"
                aria-label="Back to chats"
              >
                <ArrowLeft size={22} />
              </button>

              {/* SELECTED USER IMAGE */}
              {!selectedUser?.image ? (
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#dfe5e7] text-lg font-semibold text-[#54656f]">
                  {selectedUser?.name?.charAt(0).toUpperCase()}
                </div>
              ) : (
                <div className="size-10 shrink-0 overflow-hidden rounded-full bg-[#dfe5e7]">
                  <img
                    src={`${BACKEND_URL}${selectedUser.image}`}
                    alt={selectedUser.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              {/* SELECTED USER DETAILS */}
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[15px] font-semibold text-[#111b21] sm:text-base">
                  {selectedUser?.name}
                </h2>

                <p
                  className={`truncate text-[11px] sm:text-xs ${
                    onlineUsers.includes(chatUserId)
                      ? "text-[#00a884]"
                      : "text-[#667781]"
                  }`}
                >
                  {onlineUsers.includes(chatUserId)
                    ? "online"
                    : selectedUser?.lastSeen
                      ? `last seen ${new Date(
                          selectedUser.lastSeen,
                        ).toLocaleString([], {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : "offline"}
                </p>
              </div>
            </div>

            {/* CHAT MESSAGES */}
            <div
              onClick={() => setOpenMessageMenu(null)}
              className="whatsapp-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5 lg:px-8 lg:py-6"
            >
              <div className="mx-auto flex max-w-5xl flex-col gap-2">
                <div className="my-3 flex justify-center">
                  <span className="rounded-lg bg-white px-3 py-1 text-[10px] text-[#667781] shadow-sm">
                    TODAY
                  </span>
                </div>

                {currentMessages.map((msg, index) => {
                  const isMine = String(msg.sender) === String(user?._id);

                  return (
                    <div
                      key={msg._id || index}
                      className={`flex ${
                        isMine ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`relative max-w-[88%] rounded-lg shadow-sm sm:max-w-[75%] lg:max-w-[65%] ${
                          msg.type === "text" ? "px-3 py-2" : "p-1"
                        } ${isMine ? "bg-[#d9fdd3]" : "bg-white"}`}
                      >
                        {msg._id && (
                          <div className="absolute right-1 top-1 z-30">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMessageMenu((prev) =>
                                  prev === msg._id ? null : msg._id,
                                );
                              }}
                              className="flex size-7 items-center justify-center   text-[#54656f]  transition hover:text-green-400 "
                              title="Message options"
                            >
                              <MoreVertical size={17} />
                            </button>

                            {openMessageMenu === msg._id && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 bottom-8 z-50 w-52 overflow-hidden rounded-xl border border-[#e9edef] bg-white py-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.18)]"
                              >
                                <button
                                  type="button"
                                  onClick={() => deleteMessageForMe(msg)}
                                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-[#111b21] transition hover:bg-[#f5f6f6]"
                                >
                                  <Trash2 size={17} />
                                  <span>Delete for me</span>
                                </button>

                                {isMine && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      deleteMessageForEveryone(msg)
                                    }
                                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-[#dc2626] transition hover:bg-red-50"
                                  >
                                    <Trash2 size={17} />
                                    <span>Delete for everyone</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        <div>
                          {msg.type === "image" ? (
                            <img
                              src={`${BACKEND_URL}${msg.content}`}
                              alt="sent"
                              className="max-h-80 max-w-full rounded-lg object-contain sm:max-w-80 lg:max-w-100"
                            />
                          ) : msg.type === "video" ? (
                            <video
                              src={`${BACKEND_URL}${msg.content}`}
                              controls
                              className="max-h-80 max-w-full rounded-lg sm:max-w-80 lg:max-w-100"
                            />
                          ) : msg.type === "audio" ? (
                            <audio
                              src={`${BACKEND_URL}${msg.content}`}
                              controls
                              preload="metadata"
                              className="w-55 max-w-full p-2 sm:w-64"
                            />
                          ) : (
                            <p className="wrap-break-words px-2 py-1 pr-8 text-[13px] leading-5 text-[#111b21] sm:text-[14px]">
                              {msg.content}
                            </p>
                          )}

                          <div className="flex items-center justify-end gap-1 px-1 pb-1">
                            <span className="text-[10px] text-[#667781]">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>

                            {isMine && (
                              <CheckCheck
                                size={15}
                                className={
                                  msg.seen ? "text-[#53bdeb]" : "text-[#8696a0]"
                                }
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div ref={chatEndRef} />
              </div>
            </div>

            {/* CHAT FOOTER */}
            <div className="relative z-20 shrink-0 bg-[#f0f2f5] px-2 py-2 sm:px-4 sm:py-3">
              <form
                onSubmit={sendMessage}
                className="flex min-w-0 items-center gap-2 sm:gap-3"
              >
                {audioPreview ? (
                  /* AUDIO PREVIEW */
                  <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl bg-white p-1.5 sm:gap-2 sm:p-2">
                    <audio
                      src={audioPreviewUrl}
                      controls
                      className="h-10 min-w-0 flex-1"
                    />

                    <button
                      type="button"
                      onClick={cancelVoicePreview}
                      disabled={isUploadingAudio}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-red-500 hover:bg-red-50 disabled:opacity-50"
                      title="Cancel voice message"
                    >
                      <X size={19} />
                    </button>

                    <button
                      type="button"
                      onClick={sendVoiceMessage}
                      disabled={isUploadingAudio}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white hover:bg-[#008f72] disabled:opacity-50 sm:size-10"
                      title="Send voice message"
                    >
                      {isUploadingAudio ? (
                        <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <Send size={17} />
                      )}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* EMOJI BUTTON */}
                    <button
                      type="button"
                      onClick={() => setShowEmoji((prev) => !prev)}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-[#54656f] hover:bg-[#e2e6e9] sm:size-10"
                    >
                      <Smile size={21} />
                    </button>

                    {/* EMOJI PANEL */}
                    {showEmoji && (
                      <div
                        ref={emojiRef}
                        onClick={(e) => e.stopPropagation()}
                        className="whatsapp-scroll fixed bottom-20 left-2 right-2 z-50 h-64 overflow-y-auto overscroll-contain rounded-xl bg-white p-3 shadow-xl sm:absolute sm:bottom-20 sm:left-2 sm:right-auto sm:h-80 sm:w-80 sm:p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-sm font-semibold text-[#111b21]">
                            Emoji
                          </p>

                          <button
                            type="button"
                            onClick={() => setShowEmoji(false)}
                            className="rounded-full p-1 text-[#667781] hover:bg-gray-100"
                          >
                            <X size={18} />
                          </button>
                        </div>

                        <div className="grid grid-cols-8 gap-2 text-xl sm:text-2xl">
                          {[
                            "😀",
                            "😃",
                            "😄",
                            "😁",
                            "😆",
                            "😂",
                            "🤣",
                            "🥹",
                            "😊",
                            "😍",
                            "🥰",
                            "😘",
                            "😉",
                            "😎",
                            "🤩",
                            "😭",
                            "😢",
                            "😡",
                            "🤔",
                            "🙄",
                            "😴",
                            "🤗",
                            "🫡",
                            "🫶",
                            "❤️",
                            "🩷",
                            "💔",
                            "💕",
                            "💯",
                            "🔥",
                            "✨",
                            "🎉",
                            "👍",
                            "👎",
                            "👏",
                            "🙏",
                            "🙌",
                            "💪",
                            "🤝",
                            "👌",
                            "🥳",
                            "😋",
                            "🤭",
                            "😅",
                            "😇",
                            "💀",
                            "🌹",
                            "❤️‍🔥",
                          ].map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setMessage((prev) => prev + emoji);
                              }}
                              className="rounded-lg p-1 transition hover:scale-125 hover:bg-gray-100"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* ATTACHMENT BUTTON */}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      type="button"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-[#54656f] hover:bg-[#e2e6e9] sm:size-10"
                    >
                      <Paperclip size={21} />
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleImage}
                      className="hidden"
                    />

                    {/* MEDIA PREVIEW OVERLAY */}
                    {preview && (
                      <div className="fixed inset-0 z-60 flex flex-col items-center justify-center bg-[#F7F5EF] p-3 pt-16 sm:p-6">
                        <div className="relative flex max-h-[75vh] max-w-full items-center justify-center">
                          {previewType === "image" ? (
                            <img
                              src={preview}
                              alt="preview"
                              className="max-h-[70vh] max-w-full rounded-lg object-contain"
                            />
                          ) : (
                            <video
                              src={preview}
                              controls
                              className="max-h-[70vh] max-w-full rounded-lg"
                            />
                          )}

                          <button
                            type="button"
                            onClick={removePreview}
                            className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                          >
                            <X size={19} />
                          </button>
                        </div>

                        <p className="mt-3 max-w-full truncate text-sm text-[#667781]">
                          {pimage?.name}
                        </p>

                        <button
                          type="button"
                          onClick={handlePreviewSend}
                          disabled={isMediaSending}
                          className="mt-5 flex h-11 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-[#00a884] font-semibold text-white hover:bg-[#008f72] disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {isMediaSending ? (
                            <span className="size-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          ) : (
                            <>
                              <Send size={18} />
                              Send
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* MESSAGE INPUT */}
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      disabled={!!pimage}
                      placeholder={pimage ? "Media selected" : "Type a message"}
                      className="h-10 min-w-0 flex-1 rounded-lg bg-white px-3 text-[13px] text-[#111b21] outline-none placeholder:text-[#667781] focus:ring-1 focus:ring-[#00a884] disabled:cursor-not-allowed disabled:bg-[#e9edef] sm:h-11 sm:px-4 sm:text-sm"
                    />

                    {/* RECORDING / SEND BUTTON */}
                    {isRecording ? (
                      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        <span className="text-xs font-medium tabular-nums text-red-500 sm:text-sm">
                          ● {formatRecordingTime(recordingTime)}
                        </span>

                        <button
                          type="button"
                          onClick={stopVoiceRecording}
                          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 sm:size-11"
                          title="Stop recording"
                        >
                          <span className="size-3 rounded-sm bg-white" />
                        </button>
                      </div>
                    ) : message.trim() || pimage ? (
                      <button
                        type="button"
                        onClick={handleSendClick}
                        disabled={isMediaSending}
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white transition hover:bg-[#008f72] disabled:cursor-not-allowed disabled:opacity-70 sm:size-11"
                        title="Send message"
                      >
                        {isMediaSending ? (
                          <span className="size-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        ) : (
                          <Send size={18} />
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startVoiceRecording}
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-500 text-white transition hover:bg-red-600 sm:size-11"
                        title="Record voice"
                      >
                        <Mic size={21} />
                      </button>
                    )}
                  </>
                )}
              </form>
            </div>
          </>
        )}

        <DeleteMessageDialog
          isOpen={deleteDialog.isOpen}
          title={
            deleteDialog.type === "everyone"
              ? "Delete for everyone?"
              : "Delete for you?"
          }
          message={
            deleteDialog.type === "everyone"
              ? "This message will be deleted for everyone in this chat."
              : "This message will only be deleted from your chat."
          }
          onCancel={closeDeleteDialog}
          onConfirm={handleConfirmDelete}
        />
      </div>
    </div>
  );
}
