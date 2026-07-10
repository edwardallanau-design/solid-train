import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/auth.config";

export default async function Home() {
  const session = await auth();
  const role = session?.user?.role;
  redirect(role ? ROLE_HOME[role] : "/login");
}
