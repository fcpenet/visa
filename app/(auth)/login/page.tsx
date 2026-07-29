import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "login — visa" };

export default function LoginPage() {
  return <LoginForm />;
}
