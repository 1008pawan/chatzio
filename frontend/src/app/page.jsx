"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getUserId } from "@/lib/api";

export default function Page() {
  const router = useRouter();
  useEffect(() => {
    router.replace(getUserId() ? "/home" : "/login");
  }, [router]);
  return null;
}
