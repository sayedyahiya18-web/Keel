import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
        404
      </p>
      <h1 className="text-sm font-semibold">Page not found</h1>
      <p className="max-w-sm text-xs text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Button size="sm" asChild>
        <Link href="/">Back to dashboard</Link>
      </Button>
    </div>
  );
}
