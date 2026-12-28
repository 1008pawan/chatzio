"use client";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { ThemeToggle } from "@/components/theme/ThemeProvider";
import {
  IconArrowRight,
  IconAt,
  IconLock,
  IconMessageCircle,
  IconShieldCheck,
  IconSparkles,
} from "@tabler/icons-react";

const LoginSchema = Yup.object().shape({
  username: Yup.string().required("Username is required"),
  password: Yup.string().required("Password is required"),
});

const Login = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const formik = useFormik({
    initialValues: {
      username: "",
      password: "",
    },
    validationSchema: LoginSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        const res = await api.post("/user/authenticate", values);

        if (res.data?.token) {
          toast.success("Login successful!");
          localStorage.setItem("token", res.data.token);
          resetForm();
          router.push("/home");
        } else {
          toast.error("Invalid response. Please try again.");
        }
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Login failed. Please try again.",
        );
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <main className="relative min-h-dvh bg-[var(--background)] text-[var(--text)] lg:grid lg:grid-cols-2">
      <div className="fixed right-[calc(1rem+env(safe-area-inset-right))] top-[calc(1rem+env(safe-area-inset-top))] z-30 sm:right-[calc(1.5rem+env(safe-area-inset-right))] sm:top-[calc(1.5rem+env(safe-area-inset-top))]">
        <ThemeToggle />
      </div>

      <section className="relative hidden overflow-hidden border-r border-[var(--border)] bg-[var(--sidebar)] p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-28 -top-28 size-96 rounded-full bg-[var(--accent)]/10 blur-3xl" />
        <div className="absolute -bottom-36 -left-20 size-96 rounded-full bg-[var(--accent)]/10 blur-3xl" />
        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lg">
            <IconMessageCircle size={27} />
          </span>
          <span className="text-2xl font-bold tracking-tight">Chatzio</span>
        </Link>

        <div className="relative z-10 max-w-xl">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
            <IconSparkles size={16} className="text-[var(--accent)]" />
            Your people, one message away
          </span>
          <h2 className="text-5xl font-bold leading-[1.12] tracking-tight xl:text-6xl">
            Make room for
            <span className="block text-[var(--accent)]">
              better conversations.
            </span>
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[var(--muted)]">
            Catch up, share a moment, and stay close to the people who matter.
          </p>

          <div className="mt-10 flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
              <IconShieldCheck size={23} />
            </span>
            <div>
              <p className="font-semibold">A space that feels like yours</p>
              <p className="mt-0.5 text-sm text-[var(--muted)]">
                Private chats, groups and 24-hour status updates.
              </p>
            </div>
          </div>
        </div>
        <p className="relative z-10 text-sm text-[var(--muted)]">
          Good to have you back.
        </p>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-5 py-24 sm:px-10 lg:px-12">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-10 flex items-center justify-center gap-2 lg:hidden"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
              <IconMessageCircle size={23} />
            </span>
            <span className="text-xl font-bold">Chatzio</span>
          </Link>
          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold text-[var(--accent)]">
              WELCOME BACK
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Sign in to Chatzio
            </h1>
            <p className="mt-2 text-[var(--muted)]">
              Pick up right where your conversations left off.
            </p>
          </div>

          <form onSubmit={formik.handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="username"
                className="mb-2 block text-sm font-semibold"
              >
                Username
              </label>
              <div
                className={`flex h-12 items-center gap-3 rounded-xl border bg-[var(--surface)] px-3.5 transition focus-within:ring-2 focus-within:ring-[var(--accent)]/20 ${formik.errors.username && formik.touched.username ? "border-red-400" : "border-[var(--border)] focus-within:border-[var(--accent)]"}`}
              >
                <IconAt size={19} className="shrink-0 text-[var(--muted)]" />
                <input
                  type="text"
                  id="username"
                  name="username"
                  placeholder="Your username"
                  onChange={formik.handleChange}
                  value={formik.values.username}
                  onBlur={formik.handleBlur}
                  autoFocus
                  autoComplete="username"
                  className="h-full min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                />
              </div>
              {formik.errors.username && formik.touched.username && (
                <p role="alert" className="mt-1.5 text-xs text-red-500">
                  {formik.errors.username}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold"
              >
                Password
              </label>
              <div
                className={`flex h-12 items-center gap-3 rounded-xl border bg-[var(--surface)] px-3.5 transition focus-within:ring-2 focus-within:ring-[var(--accent)]/20 ${formik.errors.password && formik.touched.password ? "border-red-400" : "border-[var(--border)] focus-within:border-[var(--accent)]"}`}
              >
                <IconLock size={19} className="shrink-0 text-[var(--muted)]" />
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  onChange={formik.handleChange}
                  value={formik.values.password}
                  onBlur={formik.handleBlur}
                  autoComplete="current-password"
                  className="h-full min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}
                  className="shrink-0 p-1 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {formik.errors.password && formik.touched.password && (
                <p role="alert" className="mt-1.5 text-xs text-red-500">
                  {formik.errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={formik.isSubmitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 font-semibold text-white shadow-lg shadow-[var(--accent)]/15 transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {formik.isSubmitting ? "Signing in..." : "Sign in"}
              {!formik.isSubmitting && <IconArrowRight size={19} />}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[var(--muted)]">
            New to Chatzio?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              Create an account
            </Link>
          </p>
          <p className="mt-10 text-center text-xs text-[var(--muted)]">
            By continuing, you agree to keep your conversations kind and
            respectful.
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;
