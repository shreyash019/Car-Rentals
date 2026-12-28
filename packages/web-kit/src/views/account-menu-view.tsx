import { Badge, DropdownMenu, MenuItem, MenuSection, TriggerButton } from "@car-rentals/ui";

/** A page of this app (`href`), or something else to do, such as opening another app. */
export type AccountMenuItem = { label: string } & ({ href: string } | { onAction: () => void });

type AccountMenuViewProps = {
  user: { name: string; firstName: string; roleLabel: string };
  items: AccountMenuItem[];
  /** Messages that weren't read yet. */
  newCount?: number;
  onLogout: () => void;
};

/** The person's name in the header. It opens their pages and the way out. The same in every app. */
export function AccountMenuView({ user, items, newCount = 0, onLogout }: AccountMenuViewProps) {
  return (
    <DropdownMenu
      label="Your account"
      trigger={
        <TriggerButton variant="outline" size="sm" className="max-w-40">
          <span className="truncate">{user.firstName}</span>
          {newCount > 0 && (
            <Badge tone="primary" className="fx-pop-in">
              {newCount}
              <span className="sr-only"> new messages</span>
            </Badge>
          )}
        </TriggerButton>
      }
    >
      <MenuSection title={`${user.name} · ${user.roleLabel}`}>
        {items.map(({ label, ...target }) => (
          <MenuItem key={label} {...target}>
            {label}
          </MenuItem>
        ))}
        <MenuItem onAction={onLogout}>Log out</MenuItem>
      </MenuSection>
    </DropdownMenu>
  );
}
