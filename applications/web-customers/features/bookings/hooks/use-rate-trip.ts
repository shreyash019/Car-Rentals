import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { ratingFormSchema, toUserError, type RatingForm, type RatingFormValues } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";
import { useFocusFirstError } from "@/lib/use-focus-first-error";

const EMPTY: RatingFormValues = { stars: null, comment: "" };

export function useRateTrip(bookingId: string) {
  const queryClient = useQueryClient();
  const { control, register, setValue, handleSubmit, formState } = useForm({
    resolver: zodResolver(ratingFormSchema),
    defaultValues: EMPTY,
  });
  const { errors, isSubmitted, submitCount } = formState;
  const rate = useMutation({
    mutationFn: (form: RatingForm) => services.bookings.rate(bookingId, form),
    onSuccess() {
      toast.success("Thank you for your rating");
      return queryClient.invalidateQueries();
    },
  });
  return {
    formRef: useFocusFirstError(submitCount),
    stars: useWatch({ control, name: "stars" }),
    onStarsChange: (stars: number) => setValue("stars", stars, { shouldValidate: isSubmitted }),
    commentField: register("comment"),
    errors: { stars: errors.stars?.message, comment: errors.comment?.message },
    formError: rate.error && toUserError(rate.error).message,
    isBusy: rate.isPending || rate.isSuccess,
    onSubmit: handleSubmit((form) => rate.mutate(form)),
  };
}
export type RateTripState = ReturnType<typeof useRateTrip>;
