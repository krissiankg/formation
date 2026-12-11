import type { Enrollment, PaymentKind } from "@/lib/types";
import { formatFcfa } from "@/lib/format";
import { getInstallmentLabel } from "@/lib/programme/installments";

const paymentOrder: PaymentKind[] = ["registration", "start", "month1", "month3"];

export type PaymentDisplayItem = {
  kind: PaymentKind;
  label: string;
  amount: string;
  status: "payé" | "à venir" | "planifié";
};

export function getPaymentSchedule(enrollment: Enrollment): PaymentDisplayItem[] {
  const sorted = [...enrollment.payments].sort(
    (a, b) => paymentOrder.indexOf(a.kind) - paymentOrder.indexOf(b.kind),
  );

  let foundNext = false;

  return sorted.map((payment) => {
    let status: PaymentDisplayItem["status"];
    if (payment.status === "paid") {
      status = "payé";
    } else if (!foundNext) {
      status = "à venir";
      foundNext = true;
    } else {
      status = "planifié";
    }

    return {
      kind: payment.kind,
      label: getInstallmentLabel(payment.kind),
      amount: formatFcfa(payment.amount),
      status,
    };
  });
}

export function getNextPayment(enrollment: Enrollment) {
  const schedule = getPaymentSchedule(enrollment);
  return schedule.find((p) => p.status === "à venir") ?? null;
}

/**
 * Un inscrit qui n'a encore rien payé peut être supprimé de la liste par le formateur.
 * Dès qu'un paiement est enregistré, on garde l'inscrit : ses reçus et son historique restent consultables.
 */
export function canDeleteEnrollment(enrollment: Pick<Enrollment, "payments">): boolean {
  return !enrollment.payments.some((payment) => payment.status === "paid");
}
