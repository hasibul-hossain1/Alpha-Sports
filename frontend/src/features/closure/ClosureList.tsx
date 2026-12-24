"use client";

import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ListState } from "@/components/data/ListState";
import { FormDialog } from "@/components/form/FormDialog";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/date";
import { useListClosuresQuery, useReopenFieldMutation, type Closure } from "./closureApi";
import { CloseFieldForm } from "./CloseFieldForm";

const columns: Column<Closure>[] = [
  { header: "Closed from", cell: (closure) => <span className="font-medium">{formatDateTime(closure.startAt)}</span> },
  { header: "Open again at", cell: (closure) => formatDateTime(closure.endAt) },
  { header: "Reason", cell: (closure) => closure.reason ?? <span className="text-muted-foreground">None</span> },
  { header: "Change", cell: (closure) => <Reopen closure={closure} /> },
];

export function ClosureList() {
  const query = useListClosuresQuery();
  return (
    <>
      <PageHeader title="Closed times" description="Times when nobody can book, for example for rain or repairs.">
        <FormDialog trigger={<Button>Close the field</Button>} title="Close the field">
          {(close) => <CloseFieldForm onDone={close} />}
        </FormDialog>
      </PageHeader>
      <ListState
        query={query}
        empty={{ title: "The field is open as usual", description: "Current and coming closures show up here." }}
      >
        {(closures) => <DataTable label="Closed times" columns={columns} rows={closures} />}
      </ListState>
    </>
  );
}

function Reopen({ closure }: { closure: Closure }) {
  const [reopenField] = useReopenFieldMutation();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm">
          Open again
        </Button>
      }
      title="Open the field for this time?"
      description={`Customers can book from ${formatDateTime(closure.startAt)} to ${formatDateTime(closure.endAt)} again.`}
      action="Open again"
      onConfirm={async () => {
        await reopenField(closure.id).unwrap();
        toast.success("The field is open again for this time.");
      }}
    />
  );
}
