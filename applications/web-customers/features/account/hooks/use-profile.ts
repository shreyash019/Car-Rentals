import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { COUNTRY_CODES, profileFormSchema, toProfileForm, toUserError, type ProfileForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useOnLeave } from "@car-rentals/web-kit";
import { useSession, useSetSession } from "@/features/auth";
import { services } from "@/lib/services";

const COUNTRY_OPTIONS = COUNTRY_CODES.map((code) => ({ value: code, label: code }));

export function useProfile() {
  const { user } = useSession();
  const setSession = useSetSession();
  const { register, handleSubmit, reset, formState } = useForm<ProfileForm>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { name: "", countryCode: COUNTRY_CODES[0], phone: "" },
    values: user ? toProfileForm(user) : undefined,
  });
  const save = useMutation({
    mutationFn: (form: ProfileForm) => services.session.updateProfile(form),
    onSuccess(saved) {
      setSession(saved);
      toast.success("Your profile is saved");
    },
  });
  // Changes that weren't saved are gone after leaving the page.
  useOnLeave(() => {
    save.reset();
    reset();
  });
  const { errors, isDirty } = formState;
  if (!user) return { status: "LOADING" } as const;
  return {
    status: "READY",
    email: user.email,
    countryCodes: COUNTRY_OPTIONS,
    fields: { name: register("name"), countryCode: register("countryCode"), phone: register("phone") },
    errors: { name: errors.name?.message, phone: errors.phone?.message },
    formError: save.error && toUserError(save.error).message,
    isBusy: save.isPending,
    canSave: isDirty,
    onSubmit: handleSubmit((form) => save.mutate(form)),
  } as const;
}
export type ProfileState = Extract<ReturnType<typeof useProfile>, { status: "READY" }>;
