import { Alert } from "@car-rentals/ui";

export function CheckSearchView() {
  return (
    <Alert tone="warning" role="status" title="Check your search">
      A place is missing, or we don&apos;t know it. Choose both places and search again.
    </Alert>
  );
}
