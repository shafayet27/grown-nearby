export type MoneyOrder = {
  status: string;
  payment_status: string;
  seller_amount_pence: number;
  commission_pence: number;
  payout_status: string;
};

// Works out the numbers on the seller's overview and payments pages from their paid orders
export function summarise(orders: MoneyOrder[]) {
  const paid = orders.filter((o) => o.payment_status === "paid");
  const sum = (list: MoneyOrder[], pick: (o: MoneyOrder) => number) => list.reduce((s, o) => s + pick(o), 0);

  const completed = paid.filter((o) => o.status === "completed");
  const inProgress = paid.filter((o) => ["placed", "confirmed", "ready"].includes(o.status));

  return {
    newOrders: paid.filter((o) => o.status === "placed").length,
    toFulfil: paid.filter((o) => ["confirmed", "ready"].includes(o.status)).length,
    completedCount: completed.length,
    paidOut: sum(completed.filter((o) => o.payout_status === "paid"), (o) => o.seller_amount_pence),
    payoutDue: sum(completed.filter((o) => o.payout_status !== "paid"), (o) => o.seller_amount_pence),
    inProgress: sum(inProgress, (o) => o.seller_amount_pence),
    commission: sum(completed, (o) => o.commission_pence),
    failedPayouts: completed.filter((o) => o.payout_status === "failed").length,
  };
}
