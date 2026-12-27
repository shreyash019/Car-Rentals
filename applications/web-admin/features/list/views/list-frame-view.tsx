import type { ReactNode } from "react";
import Link from "next/link";
import { Button, EmptyState, Input, Pagination, SearchIcon, Select, buttonVariants } from "@car-rentals/ui";
import type { ListFrame } from "../hooks/use-admin-list";

type ListFrameViewProps = ListFrame & {
  /** Of the list, for screen readers. */
  label: string;
  /** What can be searched, e.g. "Name, email or phone". */
  searchHint: string;
  /** When there is nothing at all. */
  empty: { title: string; description: string };
  children: ReactNode;
};

/** Search, filter and pages around a table. */
export function ListFrameView({ label, searchHint, empty, listRef, q, onSearch, show, options, onShow, clearHref, isFiltered, total, page, pageCount, pageSize, getPageHref, children }: ListFrameViewProps) {
  if (total === 0 && !isFiltered) return <EmptyState {...empty} />;
  return (
    <section ref={listRef} aria-label={label} className="flex scroll-mt-24 flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <SearchFormView hint={searchHint} q={q} onSearch={onSearch} />
        {options.length > 0 && <Select label="Show" options={options} value={show} onChange={(event) => onShow(event.target.value)} className="sm:w-52" />}
      </div>
      <p role="status" className="text-small text-muted-foreground">
        {total} found
      </p>
      {total > 0 ? (
        children
      ) : (
        <EmptyState
          size="sm"
          title="Nothing matches"
          description="Check the spelling, or look at everything."
          action={
            <Link href={clearHref} className={buttonVariants({ variant: "outline" })}>
              Show everything
            </Link>
          }
        />
      )}
      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} getHref={getPageHref} linkComponent={Link} total={total} pageSize={pageSize} />}
    </section>
  );
}

export function SearchFormView({ hint, q, onSearch }: { hint: string } & Pick<ListFrame, "q" | "onSearch">) {
  return (
    <form role="search" onSubmit={onSearch} className="flex min-w-0 flex-1 items-end gap-2">
      {/* The key fills the field again when the link changes. */}
      <Input key={q} name="q" type="search" label="Search" placeholder={hint} defaultValue={q} maxLength={60} startIcon={<SearchIcon className="size-4" />} className="min-w-0 flex-1" />
      <Button type="submit" variant="outline">
        Search
      </Button>
    </form>
  );
}
