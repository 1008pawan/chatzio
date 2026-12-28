"use client";
import { useFormik } from "formik";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import * as Yup from "yup";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { ThemeToggle } from "@/components/theme/ThemeProvider";
import {
  IconArrowRight,
  IconAt,
  IconCamera,
  IconLock,
  IconMessageCircle,
  IconSparkles,
  IconUser,
} from "@tabler/icons-react";

const SignupSchema = Yup.object().shape({
  fullName: Yup.string()
    .min(2, "Too Short")
    .max(50, "Too Long")
    .required("Full name is required"),
  username: Yup.string()
    .min(2, "Too Short")
    .max(50, "Too Long")
    .required("Username is required"),
  profilePhoto: Yup.string(),
  password: Yup.string()
    .min(8, "Password is too short")
    .required("Password is required")
    .matches(/[a-z]/, "Password must contain a lowercase letter")
    .matches(/[A-Z]/, "Password must contain an uppercase letter")
    .matches(/[0-9]/, "Password must contain a number")
    .matches(/\W/, "Password must contain a special character"),
  confirmPassword: Yup.string()
    .required("Confirm Password is required")
    .oneOf([Yup.ref("password")], "Passwords must match"),
  gender: Yup.string().required("Gender is required"),
});

const Signup = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showCPassword, setShowCPassword] = useState(false);
  const [preview, setPreview] = useState("");
  const [formError, setFormError] = useState("");
  const [uploading, setUploading] = useState(false);

  const updateForm = useFormik({
    initialValues: {
      fullName: "",
      username: "",
      profilePhoto: "",
      password: "",
      confirmPassword: "",
      gender: "",
    },
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      setFormError("");
      try {
        const payload = {
          fullName: values.fullName,
          username: values.username,
          password: values.password,
          profilePhoto: values.profilePhoto,
          gender: values.gender,
        };
        await api.post("/user/add", payload);
        toast.success("Account created successfully!");
        resetForm();
        router.push("/login");
      } catch (err) {
        setFormError(
          err.response?.data?.message ||
            "Account creation failed. Please check your details and try again.",
        );
        toast.error("Account creation failed.");
      } finally {
        setSubmitting(false);
      }
    },
    validationSchema: SignupSchema,
  });

  const upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);

    api
      .post("/upload/profile-photo", fd)
      .then((result) => {
        toast.success(
          result.data.compressed
            ? "Profile photo compressed and uploaded"
            : "Profile photo uploaded successfully",
        );
        setPreview(result.data.secure_url);
        updateForm.setFieldValue("profilePhoto", result.data.secure_url);
        setUploading(false);
      })
      .catch((error) => {
        const message =
          error.response?.data?.message ||
          "Profile photo upload failed. Please try again.";
        toast.error(message);
        setFormError(message);
        setUploading(false);
      });
  };

  return (
    <main className="relative min-h-dvh bg-[var(--background)] text-[var(--text)] lg:grid lg:grid-cols-[0.9fr_1.1fr]">
      <div className="fixed right-[calc(1rem+env(safe-area-inset-right))] top-[calc(1rem+env(safe-area-inset-top))] z-30 sm:right-[calc(1.5rem+env(safe-area-inset-right))] sm:top-[calc(1.5rem+env(safe-area-inset-top))]">
        <ThemeToggle />
      </div>

      <section className="relative hidden overflow-hidden border-r border-[var(--border)] bg-[var(--sidebar)] p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -left-28 -top-28 size-96 rounded-full bg-[var(--accent)]/10 blur-3xl" />
        <div className="absolute -bottom-36 -right-20 size-96 rounded-full bg-[var(--accent)]/10 blur-3xl" />
        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lg">
            <IconMessageCircle size={27} />
          </span>
          <span className="text-2xl font-bold tracking-tight">Chatzio</span>
        </Link>
        <div className="relative z-10 max-w-lg">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
            <IconSparkles size={16} className="text-[var(--accent)]" />A little
            closer, every day
          </span>
          <h2 className="text-5xl font-bold leading-[1.12] tracking-tight xl:text-6xl">
            Your circle.
            <span className="block text-[var(--accent)]">
              Your conversations.
            </span>
          </h2>
          <p className="mt-6 max-w-md text-lg leading-8 text-[var(--muted)]">
            Bring your favorite people together and make every conversation
            count.
          </p>
          <div className="mt-10 flex -space-x-3">
            {[
              "bg-emerald-500",
              "bg-sky-500",
              "bg-violet-500",
              "bg-amber-500",
            ].map((color, index) => (
              <span
                key={color}
                className={`flex size-11 items-center justify-center rounded-full border-4 border-[var(--sidebar)] ${color} text-sm font-bold text-white`}
              >
                {["C", "H", "A", "+"][index]}
              </span>
            ))}
            <span className="ml-5 self-center text-sm text-[var(--muted)]">
              Good things happen when we connect.
            </span>
          </div>
        </div>
        <p className="relative z-10 text-sm text-[var(--muted)]">
          Start with a hello.
        </p>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-4 py-20 sm:px-8 lg:px-12">
        <div className="w-full max-w-2xl">
          <Link
            href="/"
            className="mb-8 flex items-center justify-center gap-2 lg:hidden"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
              <IconMessageCircle size={23} />
            </span>
            <span className="text-xl font-bold">Chatzio</span>
          </Link>
          <div className="mb-7 text-center sm:text-left">
            <p className="mb-2 text-sm font-semibold text-[var(--accent)]">
              JOIN CHATZIO
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Create your account
            </h1>
            <p className="mt-2 text-[var(--muted)]">
              It only takes a moment to get started.
            </p>
          </div>

          <form
            onSubmit={updateForm.handleSubmit}
            className="rounded-3xl border border-[var(--border)] bg-[var(--sidebar)] p-5 shadow-xl shadow-black/5 sm:p-8"
          >
            <div className="mb-6 flex flex-col items-center gap-3 sm:flex-row">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-2 border-[var(--border)] bg-[var(--surface)]">
                {preview ? (
                  <img
                    src={preview}
                    alt="Profile preview"
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center text-[var(--muted)]">
                    <IconUser size={26} />
                  </div>
                )}
                {uploading && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/45">
                    <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  </span>
                )}
              </div>
              <div className="text-center sm:text-left">
                <p className="font-semibold">Add a profile photo</p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Help your friends recognize you
                </p>
                <label
                  htmlFor="profilePhoto"
                  className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold hover:bg-[var(--surface-hover)]"
                >
                  <IconCamera size={17} />{" "}
                  {uploading ? "Uploading..." : "Choose photo"}
                </label>
                <input
                  id="profilePhoto"
                  type="file"
                  accept="image/*"
                  onChange={upload}
                  disabled={uploading}
                  className="sr-only"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Full name
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  placeholder="e.g. Alex Morgan"
                  autoComplete="name"
                  onChange={updateForm.handleChange}
                  value={updateForm.values.fullName}
                  onBlur={updateForm.handleBlur}
                  className={`h-11 w-full rounded-xl border bg-[var(--surface)] px-3.5 text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:ring-2 focus:ring-[var(--accent)]/20 ${updateForm.errors.fullName && updateForm.touched.fullName ? "border-red-400" : "border-[var(--border)] focus:border-[var(--accent)]"}`}
                />
                {updateForm.errors.fullName && updateForm.touched.fullName && (
                  <p role="alert" className="mt-1 text-xs text-red-500">
                    {updateForm.errors.fullName}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Username
                </label>
                <div
                  className={`flex h-11 items-center gap-2 rounded-xl border bg-[var(--surface)] px-3.5 focus-within:ring-2 focus-within:ring-[var(--accent)]/20 ${updateForm.errors.username && updateForm.touched.username ? "border-red-400" : "border-[var(--border)] focus-within:border-[var(--accent)]"}`}
                >
                  <IconAt size={17} className="text-[var(--muted)]" />
                  <input
                    type="text"
                    id="username"
                    name="username"
                    placeholder="Choose a username"
                    autoComplete="username"
                    onChange={updateForm.handleChange}
                    value={updateForm.values.username}
                    onBlur={updateForm.handleBlur}
                    className="min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                  />
                </div>
                {updateForm.errors.username && updateForm.touched.username && (
                  <p role="alert" className="mt-1 text-xs text-red-500">
                    {updateForm.errors.username}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Password
                </label>
                <div
                  className={`flex h-11 items-center gap-2 rounded-xl border bg-[var(--surface)] px-3.5 focus-within:ring-2 focus-within:ring-[var(--accent)]/20 ${updateForm.errors.password && updateForm.touched.password ? "border-red-400" : "border-[var(--border)] focus-within:border-[var(--accent)]"}`}
                >
                  <IconLock size={17} className="text-[var(--muted)]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    placeholder="Create a password"
                    autoComplete="new-password"
                    onChange={updateForm.handleChange}
                    value={updateForm.values.password}
                    onBlur={updateForm.handleBlur}
                    className="min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((value) => !value)}
                    className="text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {updateForm.errors.password && updateForm.touched.password && (
                  <p role="alert" className="mt-1 text-xs text-red-500">
                    {updateForm.errors.password}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Confirm password
                </label>
                <div
                  className={`flex h-11 items-center gap-2 rounded-xl border bg-[var(--surface)] px-3.5 focus-within:ring-2 focus-within:ring-[var(--accent)]/20 ${updateForm.errors.confirmPassword && updateForm.touched.confirmPassword ? "border-red-400" : "border-[var(--border)] focus-within:border-[var(--accent)]"}`}
                >
                  <IconLock size={17} className="text-[var(--muted)]" />
                  <input
                    type={showCPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    placeholder="Enter it again"
                    autoComplete="new-password"
                    onChange={updateForm.handleChange}
                    value={updateForm.values.confirmPassword}
                    onBlur={updateForm.handleBlur}
                    className="min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                  />
                  <button
                    type="button"
                    aria-label={
                      showCPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowCPassword((value) => !value)}
                    className="text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    {showCPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {updateForm.errors.confirmPassword &&
                  updateForm.touched.confirmPassword && (
                    <p role="alert" className="mt-1 text-xs text-red-500">
                      {updateForm.errors.confirmPassword}
                    </p>
                  )}
              </div>
            </div>

            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-semibold">Gender</legend>
              <div className="flex flex-wrap gap-2">
                {["male", "female", "other"].map((gender) => (
                  <label
                    key={gender}
                    className={`cursor-pointer rounded-full border px-4 py-2 text-sm capitalize transition ${updateForm.values.gender === gender ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]" : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"}`}
                  >
                    <input
                      type="radio"
                      name="gender"
                      value={gender}
                      checked={updateForm.values.gender === gender}
                      onChange={() =>
                        updateForm.setFieldValue("gender", gender)
                      }
                      className="sr-only"
                    />
                    {gender}
                  </label>
                ))}
              </div>
              {updateForm.errors.gender && updateForm.touched.gender && (
                <p role="alert" className="mt-1 text-xs text-red-500">
                  {updateForm.errors.gender}
                </p>
              )}
            </fieldset>

            {formError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500"
              >
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={updateForm.isSubmitting || uploading}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 font-semibold text-white shadow-lg shadow-[var(--accent)]/15 transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {updateForm.isSubmitting
                ? "Creating account..."
                : "Create account"}
              {!updateForm.isSubmitting && <IconArrowRight size={19} />}
            </button>
            <p className="mt-5 text-center text-sm text-[var(--muted)]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>

          <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-[var(--muted)]">
            <IconSparkles size={15} className="text-[var(--accent)]" />
            Your next favorite conversation starts here.
          </p>
        </div>
      </section>
    </main>
  );
};

export default Signup;
