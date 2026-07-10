import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/auth.config";
import { LoginForm } from "@/app/login/login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.role) {
    redirect(ROLE_HOME[session.user.role]);
  }

  return (
    <div className="flex flex-1 items-center justify-center">
      <LoginForm />
    </div>
  );
}
