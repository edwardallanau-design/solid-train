"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { withActionHandler } from "@/lib/actions";
import { InvalidCredentialsError } from "@/lib/errors";

export const login = withActionHandler("login", async (formData: FormData) => {
  const email = formData.get("email");
  const password = formData.get("password");

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      throw new InvalidCredentialsError();
    }
    throw err;
  }

  return null;
});
