import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { loginFormSchema, toUserError, type LoginForm } from "@car-rentals/core";
import { services } from "@/lib/services";
import { safeNext, withNext } from "./safe-next";
import { useSession, useSetSession } from "./use-session";

/** `sample` is a login that people can use in the demo. */
export function useLogin(sample?: LoginForm) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const setSession = useSetSession();
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const { register, handleSubmit, reset, formState } = useForm<LoginForm>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });
  const login = useMutation({
    mutationFn: (form: LoginForm) => services.session.login(form),
    onSuccess(user) {
      setSession(user);
      router.replace(next);
    },
  });

  return {
    // After a login on this page, the next page is already opening.
    loggedInAs: login.isIdle ? session.user?.name : undefined,
    continueHref: next,
    fields: { email: register("email"), password: register("password") },
    errors: { email: formState.errors.email?.message, password: formState.errors.password?.message },
    formError: login.error && toUserError(login.error).message,
    isBusy: login.isPending || login.isSuccess,
    isPasswordVisible,
    onTogglePassword: () => setPasswordVisible((visible) => !visible),
    onSubmit: handleSubmit((form) => login.mutate(form)),
    onUseSample: sample && (() => reset(sample)),
    registerHref: withNext("/register", next),
    forgotPasswordHref: withNext("/forgot-password", next),
  };
}
export type LoginState = ReturnType<typeof useLogin>;
