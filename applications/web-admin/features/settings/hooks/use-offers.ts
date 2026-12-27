import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { BOOKING_MODE_OPTIONS, offerFormSchema, toUserError, type OfferForm, type OfferFormValues } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable, useFocusFirstError, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const EMPTY: OfferFormValues = { code: "", mode: "", discount: "", maxDiscount: "", endsOn: "" };
/** Without "All bookings": an offer is for one kind. */
const MODES = BOOKING_MODE_OPTIONS.filter((option) => option.value !== "");

export function useOffers() {
  const queryClient = useQueryClient();
  const reload = () => queryClient.invalidateQueries();
  const offers = toLoadable(useQuery({ queryKey: ["admin", "offers"], queryFn: () => services.adminSettings.listOffers() }));
  const end = useMutation({
    mutationFn: async (offerId: string) => void (await services.adminSettings.endOffer(offerId)),
    async onSuccess() {
      await reload();
      toast.success("The offer has ended");
    },
  });
  if (offers.status !== "READY") return offers;
  return {
    status: "READY",
    offers: offers.data,
    // The dialog waits for it, and stays open when it fails.
    onEnd: (offerId: string) => end.mutateAsync(offerId, { onError: (error) => toast.error("We couldn't end the offer", { description: toUserError(error).message }) }),
  } as const;
}
export type OffersState = Extract<ReturnType<typeof useOffers>, { status: "READY" }>;

export function useOfferForm(offerCount: number) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState } = useForm<OfferFormValues, unknown, OfferForm>({ resolver: zodResolver(offerFormSchema), defaultValues: EMPTY });
  const { errors, submitCount } = formState;
  const create = useMutation({
    mutationFn: (form: OfferForm) => services.adminSettings.createOffer(form, offerCount),
    async onSuccess({ code }) {
      await queryClient.invalidateQueries();
      reset();
      toast.success(`The offer ${code} is active`);
    },
  });
  useOnLeave(() => {
    create.reset();
    reset();
  });
  return {
    formRef: useFocusFirstError(submitCount),
    modes: MODES,
    fields: { code: register("code"), mode: register("mode"), discount: register("discount"), maxDiscount: register("maxDiscount"), endsOn: register("endsOn") },
    errors: {
      code: errors.code?.message,
      mode: errors.mode?.message,
      discount: errors.discount?.message,
      maxDiscount: errors.maxDiscount?.message,
      endsOn: errors.endsOn?.message,
    },
    formError: create.error && toUserError(create.error).message,
    isBusy: create.isPending,
    onSubmit: handleSubmit((form) => create.mutate(form)),
  };
}
export type OfferFormState = ReturnType<typeof useOfferForm>;
