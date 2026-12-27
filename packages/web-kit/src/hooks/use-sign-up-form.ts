import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { COUNTRY_CODES, registerFormSchema, toUserError, type RegisterForm } from "@car-rentals/core";
import { useOnLeave } from "./use-on-leave";

/** For the country field next to a phone number. */
export const COUNTRY_OPTIONS = COUNTRY_CODES.map((code) => ({ value: code, label: code }));

const EMPTY: RegisterForm = {
  name: "",
  email: "",
  countryCode: "+91",
  phone: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

type SignUpFormOptions = {
  send: (form: RegisterForm) => Promise<{ verificationId: string }>;
  /** A code is on its way. */
  onCodeSent: (verificationId: string) => void;
};

export function useSignUpForm({ send, onCodeSent }: SignUpFormOptions) {
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const { register, handleSubmit, reset, formState } = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: EMPTY,
  });
  const signUp = useMutation({ mutationFn: send, onSuccess: ({ verificationId }) => onCodeSent(verificationId) });
  useOnLeave(() => {
    signUp.reset();
    reset();
    setPasswordVisible(false);
  });
  const { errors } = formState;

  return {
    countryCodes: COUNTRY_OPTIONS,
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
  };
}
export type SignUpFormState = ReturnType<typeof useSignUpForm>;
