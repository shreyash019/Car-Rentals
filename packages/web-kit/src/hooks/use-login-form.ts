import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { loginFormSchema, toUserError, type LoginForm, type SessionService, type SessionUserView } from "@car-rentals/core";
import { useOnLeave } from "./use-on-leave";

type LoginFormOptions = {
  session: Pick<SessionService, "login">;
  /** A login that people can use in the demo. */
  sample?: LoginForm;
  onLoggedIn: (user: SessionUserView) => void;
};

export function useLoginForm({ session, sample, onLoggedIn }: LoginFormOptions) {
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const { register, handleSubmit, reset, setValue, formState } = useForm<LoginForm>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });
  const login = useMutation({ mutationFn: (form: LoginForm) => session.login(form), onSuccess: onLoggedIn });

  useOnLeave(() => {
    login.reset();
    reset();
    setPasswordVisible(false);
  });

  return {
    /** False from the first try on. After a login, the next page is already opening. */
    isUntouched: login.isIdle,
    fields: { email: register("email"), password: register("password") },
    errors: { email: formState.errors.email?.message, password: formState.errors.password?.message },
    formError: login.error && toUserError(login.error).message,
    isBusy: login.isPending || login.isSuccess,
    isPasswordVisible,
    onTogglePassword: () => setPasswordVisible((visible) => !visible),
    onSubmit: handleSubmit((form) => login.mutate(form)),
    onUseSample:
      sample &&
      (() => {
        setValue("email", sample.email, { shouldValidate: true });
        setValue("password", sample.password, { shouldValidate: true });
      }),
  };
}
export type LoginFormState = Omit<ReturnType<typeof useLoginForm>, "isUntouched" | "onUseSample">;
