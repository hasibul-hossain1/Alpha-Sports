"use client";

import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ActiveSwitch } from "@/components/data/ActiveSwitch";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ListState } from "@/components/data/ListState";
import { FormDialog } from "@/components/form/FormDialog";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useDeleteSportMutation, useListSportsQuery, useUpdateSportMutation, type Sport } from "./sportApi";
import { SportForm } from "./SportForm";

const columns: Column<Sport>[] = [
  { header: "Name", cell: (sport) => <span className="font-medium">{sport.name}</span> },
  { header: "Order", isNumber: true, cell: (sport) => sport.sortOrder },
  { header: "Offered", cell: (sport) => <OfferSwitch sport={sport} /> },
  { header: "Change", cell: (sport) => <SportActions sport={sport} /> },
];

export function SportList() {
  const query = useListSportsQuery("all");
  return (
    <>
      <PageHeader title="Sports" description="What customers can choose when they book.">
        <FormDialog trigger={<Button>Add sport</Button>} title="Add sport">
          {(close) => <SportForm onDone={close} />}
        </FormDialog>
      </PageHeader>
      <ListState query={query} empty={{ title: "No sports yet", description: "Customers need at least one to book." }}>
        {(sports) => <DataTable label="Sports" columns={columns} rows={sports} />}
      </ListState>
    </>
  );
}

function OfferSwitch({ sport }: { sport: Sport }) {
  const [updateSport] = useUpdateSportMutation();
  return (
    <ActiveSwitch
      label={`Offer ${sport.name}`}
      isActive={sport.isActive}
      onChange={(isActive) => updateSport({ id: sport.id, isActive }).unwrap()}
    />
  );
}

function SportActions({ sport }: { sport: Sport }) {
  const [deleteSport] = useDeleteSportMutation();
  return (
    <span className="flex gap-2">
      <FormDialog
        trigger={
          <Button variant="outline" size="sm">
            Edit
          </Button>
        }
        title={`Edit ${sport.name}`}
      >
        {(close) => <SportForm sport={sport} onDone={close} />}
      </FormDialog>
      <ConfirmDialog
        trigger={
          <Button variant="destructive" size="sm">
            Delete
          </Button>
        }
        title={`Delete ${sport.name}?`}
        description="Customers can no longer choose it. Bookings that already use it keep it."
        action="Delete sport"
        isDestructive
        onConfirm={async () => {
          await deleteSport(sport.id).unwrap();
          toast.success(`${sport.name} deleted.`);
        }}
      />
    </span>
  );
}
