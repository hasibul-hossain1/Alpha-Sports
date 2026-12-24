"use client";

import { DataTable, type Column } from "@/components/data/DataTable";
import { FilterRow, SelectFilter } from "@/components/data/Filters";
import { PagedList } from "@/components/data/PagedList";
import { SearchBox } from "@/components/data/SearchBox";
import { FormDialog } from "@/components/form/FormDialog";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUser } from "@/features/auth/UserContext";
import { formatDate, getDhakaDate } from "@/lib/date";
import { useFilters } from "@/lib/useFilters";
import { useListUsersQuery, type ListedUser } from "./userApi";
import { UserForm } from "./UserForm";

const columns: Column<ListedUser>[] = [
  {
    header: "Name",
    cell: (user) => (
      <span className="flex flex-col">
        <span className="font-medium">{user.name}</span>
        <span className="break-all text-muted-foreground">{user.email}</span>
      </span>
    ),
  },
  { header: "Mobile number", cell: (user) => <span className="tabular-nums">{user.mobileNumber}</span> },
  { header: "Joined", cell: (user) => formatDate(getDhakaDate(user.createdAt)) },
  { header: "Role", cell: (user) => user.role },
  {
    header: "Account",
    cell: ({ status }) => (
      <Badge
        className={
          status === "Active" ? "rounded-sm bg-[#dcebd0] text-[#2f5419]" : "rounded-sm bg-[#f7e2de] text-[#a32626]"
        }
      >
        {status}
      </Badge>
    ),
  },
  { header: "Change", cell: (user) => <EditUser user={user} /> },
];

export function UserList() {
  const filters = useFilters(["search", "role", "status"]);
  const { values, set } = filters;
  const query = useListUsersQuery(filters.query);
  const total = query.data?.total;

  return (
    <>
      <PageHeader title="Users" description={total !== undefined && `${total} ${total === 1 ? "person" : "people"}`} />
      <div className="flex flex-col gap-5">
        <FilterRow filters={filters}>
          <SearchBox
            key={filters.clearCount}
            label="Search name, email, or phone"
            value={values.search}
            onSearch={(search) => set({ search })}
          />
          <SelectFilter label="Role" value={values.role} onChange={(role) => set({ role })}>
            <option value="">All</option>
            <option>Player</option>
            <option>Staff</option>
            <option>Admin</option>
          </SelectFilter>
          <SelectFilter label="Account" value={values.status} onChange={(status) => set({ status })}>
            <option value="">All</option>
            <option>Active</option>
            <option>Suspended</option>
          </SelectFilter>
        </FilterRow>
        <PagedList query={query} filters={filters} items="users">
          {({ users }, isStale) => <DataTable label="Users" columns={columns} rows={users} isStale={isStale} />}
        </PagedList>
      </div>
    </>
  );
}

// The API refuses changes to your own account, so that the last admin cannot lock themselves out.
function EditUser({ user }: { user: ListedUser }) {
  if (useUser().id === user.id) return <span className="text-muted-foreground">You</span>;
  return (
    <FormDialog
      trigger={
        <Button variant="outline" size="sm">
          Edit
        </Button>
      }
      title={user.name}
      description={user.email}
    >
      {(close) => <UserForm user={user} onDone={close} />}
    </FormDialog>
  );
}
