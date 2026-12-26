import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { registerFormSchema, toUserError, type RegisterForm } from "@car-rentals/core";
import { services } from "@/lib/services";
import { useOnLeave } from "@/lib/use-on-leave";
import { safeNext, withNext } from "./safe-next";
import { useSession } from "./use-session";

const COUNTRY_CODES = ["+91", "+1"].map((code) => ({ value: code, label: code }));

const EMPTY: RegisterForm = {
  name: "",
  email: "",
  countryCode: "+91",
  phone: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

export function useRegister() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const { register, handleSubmit, reset, formState } = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: EMPTY,
  });
  const signUp = useMutation({
    mutationFn: (form: RegisterForm) => services.session.register(form),
    onSuccess: ({ verificationId }) => router.push(withNext(`/verify?id=${encodeURIComponent(verificationId)}`, next)),
  });
  useOnLeave(() => {
    signUp.reset();
    reset();
    setPasswordVisible(false);
  });
  const { errors } = formState;

  return {
    loggedInAs: session.user?.name,
    continueHref: next,
    countryCodes: COUNTRY_CODES,
    fields: {
      name: register("name"),
      email: register("email"),
      countryCode: register("countryCode"),
      phone: register("phone"),
      password: register("password"),
      confirmPassword: register("confirmPassword"),
      acceptTerms: register("acceptTerms"),
    },
    errors: {
      name: errors.name?.message,
      email: errors.email?.message,
      phone: errors.phone?.message ?? errors.countryCode?.message,
      password: errors.password?.message,
      confirmPassword: errors.confirmPassword?.message,
      acceptTerms: errors.acceptTerms?.message,
    },
    formError: signUp.error && toUserError(signUp.error).message,
    isBusy: signUp.isPending || signUp.isSuccess,
    isPasswordVisible,
    onTogglePassword: () => setPasswordVisible((visible) => !visible),
    onSubmit: handleSubmit((form) => signUp.mutate(form)),
    loginHref: withNext("/login", next),
  };
}
export type RegisterState = ReturnType<typeof useRegister>;
