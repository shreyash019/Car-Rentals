import { Alert, Button } from "@car-rentals/ui";

type LoadErrorProps = { title: string; message: string; isRetrying: boolean; onRetry?: () => void };

export function LoadError({ title, message, isRetrying, onRetry }: LoadErrorProps) {
  return (
    <Alert
      tone="danger"
      title={title}
      action={
        onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry} loading={isRetrying}>
            Try again
          </Button>
        )
      }
    >
      {message}
    </Alert>
  );
}
