import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Phone,
  Calendar,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  UserPlus,
  Image,
  X,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { axiosInstance } from "../config/axiosConfig";
import { uploadFile } from "../utils/uploadFile";

export default function SignUp() {
  const [signUp, setSignUp] = useState({
    name: "",
    email: "",
    password: "",
    number: "",
    age: "",
    image: "",
  });

  const [pimage, setPimage] = useState(null);
  const [preview, setPreview] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  //  IMAGE PREVIEW 
  useEffect(() => {
    if (!pimage) {
      setPreview("");
      return;
    }

    const imageUrl = URL.createObjectURL(pimage);
    setPreview(imageUrl);

    return () => URL.revokeObjectURL(imageUrl);
  }, [pimage]);

  //  CHANGE 
  const changeHandle = (e) => {
    const { name, value } = e.target;

    setSignUp((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  //  IMAGE 
  const handleImage = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError("Image size must be less than 4MB.");
      e.target.value = "";
      return;
    }

    setPimage(file);
    setError("");
  };

  const removeImage = () => {
    setPimage(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  //  SUBMIT 
  const submitHandle = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      if (!pimage) {
        throw new Error("Please select a signup image.");
      }

      const filePath = await uploadFile(signUp.name, pimage, "signUp");

      const productData = {
        ...signUp,
        image: filePath,
      };

      const res = await axiosInstance.post("/users/signup", productData);

      if (res.data.success) {
        setSuccess("Account created successfully!");

        setSignUp({
          name: "",
          email: "",
          password: "",
          number: "",
          age: "",
          image: "",
        });

        setPimage(null);

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        setTimeout(() => {
          navigate("/login");
        }, 1000);
      }
    } catch (error) {
      console.log(error);

      setError(
        error.response?.data?.message ||
          error.message ||
          "Signup failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={() => navigate("/")}
      className="w-full flex min-h-[calc(100vh-68px)] items-center justify-center bg-[#0b141a] px-3 py-3 sm:px-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#2a3942] bg-[#111b21] shadow-2xl lg:grid-cols-[0.85fr_1.15fr]"
      >
        {/*  LEFT PANEL  */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#202c33] p-6 lg:flex">
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-[#25D366]/10" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full border border-[#25D366]/10" />

          {/* BRAND */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366] text-[#111b21]">
              <MessageCircle size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">MineChat</h2>
              <p className="text-[11px] text-gray-400">
                Connect • Chat • Share
              </p>
            </div>
          </div>

          {/* CONTENT */}
          <div className="relative z-10 py-6">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#25D366]/20 bg-[#25D366]/10 px-3 py-1.5 text-xs text-[#25D366]">
              <Sparkles size={13} />
              Welcome to MineChat
            </div>

            <h1 className="text-3xl leading-tight font-bold text-white">
              Your world.
              <br />
              Your people.
              <br />
              <span className="text-[#25D366]">Your conversations.</span>
            </h1>

            <p className="mt-4 max-w-xs text-xs leading-6 text-gray-400">
              Create your account and stay connected with the people who matter
              most.
            </p>

            {/* CHAT CARD */}
            <div className="mt-6 rounded-xl border border-[#2a3942] bg-[#111b21] p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366]/15 text-[#25D366]">
                  <MessageCircle size={18} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-white">
                    Stay Connected
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Every conversation matters.
                  </p>
                </div>

                <div className="ml-auto h-2 w-2 rounded-full bg-[#25D366]" />
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <div className="relative z-10 flex items-center gap-2 text-[11px] text-gray-500">
            <ShieldCheck size={15} className="text-[#25D366]" />
            Your space. Your conversations.
          </div>
        </div>

        {/*  RIGHT PANEL  */}
        <div className="flex flex-col justify-center p-4 sm:p-6">
          {/* HEADER */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-2 rounded-lg p-2 text-xs text-gray-400 transition hover:bg-[#202c33] hover:text-white"
            >
              <ArrowLeft size={16} />
              Back
            </button>

            <span className="rounded-full bg-[#25D366]/10 px-3 py-1.5 text-[11px] font-semibold text-[#25D366]">
              Create Account
            </span>
          </div>

          {/* TITLE */}
          <div className="mb-3">
            <h2 className="text-xl font-bold text-white">Join MineChat</h2>

            <p className="mt-1 text-xs text-gray-400">
              Fill in your details to get started.
            </p>
          </div>

          {/* ERROR */}
          {error && (
            <div className="mb-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </div>
          )}

          {/* SUCCESS */}
          {success && (
            <div className="mb-2 rounded-lg border border-[#25D366]/30 bg-[#25D366]/10 px-3 py-2 text-xs text-[#25D366]">
              {success}
            </div>
          )}

          <form onSubmit={submitHandle}>
            {/*  AVATAR  */}
            <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#2a3942] bg-[#202c33] p-2.5">
              <div className="relative flex h-15 w-15 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#25D366]/50 bg-[#111b21]">
                {preview ? (
                  <img
                    src={preview}
                    alt="Avatar Preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User size={25} className="text-gray-500" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white">
                  Profile Avatar
                </p>

                <p className="mt-1 text-[11px] text-gray-400">
                  Choose your profile picture (Max 4MB)
                </p>

                <div className="mt-1.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-[11px] font-semibold text-[#111b21] transition hover:bg-[#20bd5a]"
                  >
                    <Image size={13} />
                    {preview ? "Change" : "Choose Image"}
                  </button>

                  {preview && (
                    <button
                      type="button"
                      onClick={removeImage}
                      className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] text-red-400 transition hover:bg-red-500/10"
                    >
                      <X size={13} />
                      Remove
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImage}
                  className="hidden"
                />
              </div>
            </div>

            {/*  NAME  */}
            <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-300">
                  Full Name
                </label>

                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="text"
                    name="name"
                    value={signUp.name}
                    onChange={changeHandle}
                    placeholder="Enter your name"
                    required
                    className="w-full rounded-lg border border-[#2a3942] bg-[#202c33] py-2 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366]"
                  />
                </div>
              </div>

              {/* PHONE */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-300">
                  Phone Number
                </label>

                <div className="relative">
                  <Phone
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="tel"
                    name="number"
                    value={signUp.number}
                    onChange={changeHandle}
                    placeholder="Enter your number"
                    required
                    className="w-full rounded-lg border border-[#2a3942] bg-[#202c33] py-2 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366]"
                  />
                </div>
              </div>

              {/* AGE */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-300">
                  Age
                </label>

                <div className="relative">
                  <Calendar
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="number"
                    name="age"
                    value={signUp.age}
                    onChange={changeHandle}
                    placeholder="Enter your age"
                    required
                    className="w-full rounded-lg border border-[#2a3942] bg-[#202c33] py-2 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366]"
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-300">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="email"
                    name="email"
                    value={signUp.email}
                    onChange={changeHandle}
                    placeholder="Enter your email"
                    required
                    className="w-full rounded-lg border border-[#2a3942] bg-[#202c33] py-2 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366]"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-gray-300">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={signUp.password}
                    onChange={changeHandle}
                    placeholder="Enter your password"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-[#2a3942] bg-[#202c33] py-2 pl-9 pr-10 text-xs text-white outline-none transition placeholder:text-gray-500 focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-[#25D366]"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/*  SUBMIT  */}
            <button
              type="submit"
              disabled={loading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] py-2.5 text-xs font-semibold text-[#111b21] transition hover:bg-[#20bd5a] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#111b21] border-t-transparent" />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  Create Account
                </>
              )}
            </button>
          </form>

          {/* LOGIN */}
          <p className="mt-3 text-center text-xs text-gray-400">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="font-semibold text-[#25D366] transition hover:text-[#20bd5a]"
            >
              Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
