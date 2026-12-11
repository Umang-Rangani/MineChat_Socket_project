import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { axiosInstance } from "../config/axiosConfig";
import { uploadFile, deleteFile } from "../utils/uploadFile";
import { useUser } from "../context/userProvider";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  ImagePlus,
  Trash2,
  Save,
  Camera,
} from "lucide-react";

export default function UserProfileChange() {
  const [product, setProduct] = useState({
    name: "",
    image: "",
    password: "",
    email: "",
    number: "",
    age: "",
  });

  const navigate = useNavigate();
  const { user, setUser } = useUser();
  const id = user._id;

  const oldImageRef = useRef("");
  const [pimage, setPimage] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // ! Create and cleanup image preview
  useEffect(() => {
    if (!pimage) {
      setLocalPreview("");
      return;
    }

    const url = URL.createObjectURL(pimage);
    setLocalPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [pimage]);

  // ! Form Handle
  const changeHandle = (e) => {
    const { name, value } = e.target;

    setProduct((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ! Image Handle
  const handleImage = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Please select JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      alert("Image size must be less than 4MB.");
      e.target.value = "";
      return;
    }

    setPimage(file);
  };

  // ! Remove Image
  const removeImage = () => {
    setPimage(null);

    setProduct((prev) => ({
      ...prev,
      image: "",
    }));

    const fileInput = document.getElementById("profileImage");

    if (fileInput) fileInput.value = "";
  };

  // ! Get User
  const getProduct = async () => {
    try {
      setLoading(true);

      const res = await axiosInstance.get(`/users/${id}`);

      setProduct(res.data);
      oldImageRef.current = res.data.image || "";
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProduct();
  }, [id]);

  // ! Update Profile
  const submitHandle = async (e) => {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);

      let imagePath = product.image;

      if (pimage) {
        imagePath = await uploadFile(product.name, pimage, "signUp");
      }

      const productData = {
        ...product,
        image: imagePath,
      };

      const res = await axiosInstance.put(`/users/${id}`, productData);

      // Delete old image after successful update
      if (oldImageRef.current && oldImageRef.current !== imagePath) {
        try {
          await deleteFile(oldImageRef.current);
        } catch (deleteError) {
          console.log("Old image delete error:", deleteError);
        }
      }

      setUser(res.data);
      navigate("/profile");
    } catch (error) {
      console.log(error);
      alert(error.response?.data?.message || "Profile update failed.");
    } finally {
      setSaving(false);
    }
  };

  const imagePreview = localPreview
    ? localPreview
    : product.image
      ? product.image.startsWith("http://") ||
        product.image.startsWith("https://")
        ? product.image
        : `${import.meta.env.VITE_BACKEND_URL}${product.image}`
      : "";

  if (loading) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center bg-[#f4f7f8]">
        <div className="size-10 animate-spin rounded-full border-4 border-[#d7eee6] border-t-[#087e70]" />
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 w-full overflow-y-auto bg-[#f4f7f8] p-2 sm:p-4 lg:overflow-hidden">
      {/* MAIN CARD */}
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#e0e8e8] bg-white shadow-sm lg:h-full lg:min-h-0">
        {/* CARD HEADER */}
        <div className="flex shrink-0 items-center gap-3 border-b border-[#edf1f1] px-4 py-3 sm:px-6">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e5f6ef] text-[#087e70]">
            <UserRound size={20} />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#172b2b] sm:text-base">
              Personal Information
            </h2>

            <p className="text-[11px] text-[#829194] sm:text-xs">
              Update your profile details and photo
            </p>
          </div>
        </div>

        {/* FORM */}
        <form
          onSubmit={submitHandle}
          className="flex flex-1 flex-col lg:min-h-0"
        >
          {/* CONTENT */}
          <div className="grid flex-1 grid-cols-1 gap-5 p-3 sm:gap-6 sm:p-5 lg:min-h-0 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-center lg:gap-8 lg:overflow-y-auto lg:p-6 xl:grid-cols-[320px_minmax(0,1fr)]">
            {/* LEFT IMAGE SECTION */}
            <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-[#dceee7] bg-gradient-to-b from-[#f0fbf6] to-[#f9fcfb] px-4 py-6 sm:px-6 sm:py-7 lg:h-full lg:min-h-[360px]">
              <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#263b3b]">
                <ImagePlus size={18} className="text-[#087e70]" />
                Profile Photo
              </div>

              {/* IMAGE */}
              <div className="relative">
                <div className="flex size-32 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[#dcefe7] text-4xl font-bold text-[#087e70] shadow-lg sm:size-36 lg:size-40">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    product.name?.charAt(0)?.toUpperCase() || (
                      <UserRound size={48} />
                    )
                  )}
                </div>

                <label
                  htmlFor="profileImage"
                  className="absolute -bottom-2 -right-2 flex size-10 cursor-pointer items-center justify-center rounded-xl border-2 border-white bg-[#087e70] text-white shadow-md transition hover:bg-[#06675c]"
                >
                  <Camera size={18} />
                </label>

                <input
                  id="profileImage"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImage}
                  className="hidden"
                />
              </div>

              <h3 className="mt-5 max-w-full truncate text-base font-bold text-[#263b3b]">
                {product.name || "Your Name"}
              </h3>

              <p className="mt-1 max-w-full break-all text-center text-xs text-[#829194]">
                {product.email}
              </p>

              {/* IMAGE BUTTONS */}
              <div className="mt-5 flex w-full max-w-sm flex-col gap-2 min-[400px]:flex-row lg:flex-col xl:flex-row">
                <label
                  htmlFor="profileImage"
                  className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#087e70] px-3 text-xs font-semibold text-white transition hover:bg-[#06675c]"
                >
                  <Camera size={15} />
                  Change Photo
                </label>

                {(product.image || pimage) && (
                  <button
                    type="button"
                    onClick={removeImage}
                    className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                )}
              </div>

              <p className="mt-3 text-center text-[10px] text-[#91a0a2]">
                JPG, PNG, WEBP · Maximum 4MB
              </p>
            </div>

            {/* RIGHT DETAILS SECTION */}
            <div className="flex min-w-0 flex-col justify-center gap-4 sm:gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                {/* NAME */}
                <div className="min-w-0">
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#526665]">
                    <UserRound size={15} className="text-[#087e70]" />
                    Full Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={product.name || ""}
                    placeholder="Enter full name"
                    onChange={changeHandle}
                    required
                    className="h-11 w-full min-w-0 rounded-xl border border-[#dce5e3] bg-[#fbfdfd] px-3 text-sm text-[#263b3b] outline-none transition placeholder:text-[#a0adad] focus:border-[#087e70] focus:bg-white focus:ring-4 focus:ring-[#087e70]/10"
                  />
                </div>

                {/* AGE */}
                <div className="min-w-0">
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#526665]">
                    <CalendarDays size={15} className="text-[#087e70]" />
                    Age
                  </label>

                  <input
                    type="number"
                    name="age"
                    min="1"
                    max="120"
                    value={product.age ?? ""}
                    placeholder="Enter age"
                    onChange={changeHandle}
                    className="h-11 w-full min-w-0 rounded-xl border border-[#dce5e3] bg-[#fbfdfd] px-3 text-sm text-[#263b3b] outline-none transition placeholder:text-[#a0adad] focus:border-[#087e70] focus:bg-white focus:ring-4 focus:ring-[#087e70]/10"
                  />
                </div>

                {/* EMAIL */}
                <div className="min-w-0">
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#526665]">
                    <Mail size={15} className="text-[#087e70]" />
                    Email Address
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={product.email || ""}
                    placeholder="Enter email address"
                    onChange={changeHandle}
                    required
                    className="h-11 w-full min-w-0 rounded-xl border border-[#dce5e3] bg-[#fbfdfd] px-3 text-sm text-[#263b3b] outline-none transition placeholder:text-[#a0adad] focus:border-[#087e70] focus:bg-white focus:ring-4 focus:ring-[#087e70]/10"
                  />
                </div>

                {/* MOBILE */}
                <div className="min-w-0">
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#526665]">
                    <Phone size={15} className="text-[#087e70]" />
                    Mobile Number
                  </label>

                  <input
                    type="tel"
                    name="number"
                    value={product.number || ""}
                    placeholder="Enter mobile number"
                    onChange={changeHandle}
                    required
                    className="h-11 w-full min-w-0 rounded-xl border border-[#dce5e3] bg-[#fbfdfd] px-3 text-sm text-[#263b3b] outline-none transition placeholder:text-[#a0adad] focus:border-[#087e70] focus:bg-white focus:ring-4 focus:ring-[#087e70]/10"
                  />
                </div>
              </div>

              {/* INFO */}
              <div className="flex items-center gap-2 rounded-xl border border-[#dceee7] bg-[#f3fbf7] px-3 py-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#e0f3e9] text-[#087e70]">
                  <UserRound size={15} />
                </div>

                <p className="text-[11px] leading-relaxed text-[#66817a]">
                  Keep your personal information accurate so your contacts can
                  recognize you.
                </p>
              </div>
            </div>
          </div>

          {/* BOTTOM ACTION */}
          <div className="flex shrink-0 flex-col gap-3 border-t border-[#edf1f1] bg-[#fbfdfd] px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-center text-[11px] text-[#91a0a2] sm:text-left">
              Your profile information is private.
            </p>

            <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:flex sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e1e9e7] bg-white px-3 text-sm font-semibold text-[#526665] shadow-sm transition hover:border-[#a9dfcb] hover:text-[#087e70]"
              >
                <ArrowLeft size={17} />
                Back
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#087e70] px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#06675c] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-6"
              >
                {saving ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Update Profile
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
