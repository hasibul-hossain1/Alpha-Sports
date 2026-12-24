import { formatMoney } from "@/lib/money";

// What a customer should know before booking. Pass the advance once it is known.
export function BookingRules({ advance }: { advance?: number }) {
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      <Rule term="The whole field">
        A slot is the full field for your group. The price does not change with the number of players.
      </Rule>
      <Rule term="Paying">
        Pay {advance === undefined ? "the advance" : `${formatMoney(advance)} or more`} online to book. Pay the rest at
        the turf, in cash.
      </Rule>
      <Rule term="Holding">Your time is held for 10 minutes while you pay. After that, others can take it.</Rule>
      <Rule term="Cancelling">
        Cancel up to 24 hours before the start. The turf keeps half of the advance and returns the rest of what you paid.
      </Rule>
    </dl>
  );
}

function Rule({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="font-semibold">{term}</dt>
      <dd className="text-muted-foreground">{children}</dd>
    </div>
  );
}
