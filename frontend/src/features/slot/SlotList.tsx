"use client";

import { ActiveSwitch } from "@/components/data/ActiveSwitch";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ListState } from "@/components/data/ListState";
import { FormDialog } from "@/components/form/FormDialog";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { formatTimeOfDay } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { GenerateSlotsForm } from "./GenerateSlotsForm";
import { useListSlotsQuery, useUpdateSlotMutation, type ManagedSlot } from "./slotApi";
import { SlotForm } from "./SlotForm";

function formatHours({ startTime, endTime }: ManagedSlot): string {
  return `${formatTimeOfDay(startTime)} to ${formatTimeOfDay(endTime)}`;
}

const columns: Column<ManagedSlot>[] = [
  { header: "Time", cell: (slot) => <span className="font-medium">{formatHours(slot)}</span> },
  { header: "Name", cell: (slot) => slot.name ?? <span className="text-muted-foreground">None</span> },
  { header: "Price", isNumber: true, cell: (slot) => formatMoney(slot.price) },
  { header: "Upcoming bookings", isNumber: true, cell: (slot) => slot.upcomingBookings },
  { header: "Offered", cell: (slot) => <OfferSwitch slot={slot} /> },
  {
    header: "Change",
    cell: (slot) => (
      <FormDialog
        trigger={
          <Button variant="outline" size="sm">
            Edit
          </Button>
        }
        title={`Edit ${formatHours(slot)}`}
      >
        {(close) => <SlotForm slot={slot} onDone={close} />}
      </FormDialog>
    ),
  },
];

export function SlotList() {
  const query = useListSlotsQuery();
  return (
    <>
      <PageHeader title="Slots" description="The sessions that customers can book every day.">
        <FormDialog
          trigger={<Button variant="outline">Generate slots</Button>}
          title="Generate slots"
          description="Fills part of the day with slots of the same length. Times that already exist are skipped."
        >
          {(close) => <GenerateSlotsForm onDone={close} />}
        </FormDialog>
        <FormDialog trigger={<Button>Add slot</Button>} title="Add slot">
          {(close) => <SlotForm onDone={close} />}
        </FormDialog>
      </PageHeader>
      <ListState
        query={query}
        empty={{ title: "No slots yet", description: "Generate a whole day at once, or add slots one by one." }}
      >
        {(slots) => <DataTable label="Slots" columns={columns} rows={slots} />}
      </ListState>
    </>
  );
}

function OfferSwitch({ slot }: { slot: ManagedSlot }) {
  const [updateSlot] = useUpdateSlotMutation();
  return (
    <ActiveSwitch
      label={`Offer ${formatHours(slot)}`}
      isActive={slot.isActive}
      onChange={(isActive) => updateSlot({ id: slot.id, isActive }).unwrap()}
    />
  );
}
