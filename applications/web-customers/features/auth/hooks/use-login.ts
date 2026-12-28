import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { loginFormSchema, toUserError, type LoginForm } from "@car-rentals/core";
import { safeNext, toPageRole, useOnLeave, withNext } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { useLoggedIn } from "./use-logged-in";
import { useOpenPageAfterLogin } from "./use-open-page";
import { useSession, useSetSession } from "./use-session";

/** The one login for every role. The account decides which page opens. */
export function useLogin() {
  const next = safeNext(useSearchParams().get("next"));
  const { isLoading } = useSession();
  const loggedIn = useLoggedIn(next);
  const setSession = useSetSession();
  const openPage = useOpenPageAfterLogin(next);
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const { register, handleSubmit, reset, setValue, formState } = useForm<LoginForm>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });
  const login = useMutation({
    mutationFn: (form: LoginForm) => services.session.login(form),
    onSuccess(user) {
      setSession(user);
      openPage(user);
    },
  });

  useOnLeave(() => {
    login.reset();
    reset();
    setPasswordVisible(false);
  });

  return {
    isLoading,
    // After a login on this page, the next page is already opening.
    loggedIn: login.isIdle ? loggedIn : null,
    /** Whose page they asked for. */
    pageRole: toPageRole(next),
    registerHref: withNext("/register", next),
    forgotPasswordHref: withNext("/forgot-password", next),
    form: {
      fields: { email: register("email"), password: register("password") },
      errors: { email: formState.errors.email?.message, password: formState.errors.password?.message },
      formError: login.error && toUserError(login.error).message,
      isBusy: login.isPending || login.isSuccess,
      isPasswordVisible,
      onTogglePassword: () => setPasswordVisible((visible) => !visible),
      onSubmit: handleSubmit((form) => login.mutate(form)),
    },
    /** Fills the form, and logs in at once. */
    onUseSample({ email, password }: LoginForm) {
      setValue("email", email, { shouldValidate: true });
      setValue("password", password, { shouldValidate: true });
      login.mutate({ email, password });
    },
  };
}
export type LoginState = ReturnType<typeof useLogin>;
