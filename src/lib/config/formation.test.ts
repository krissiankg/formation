import { describe, expect, it } from "vitest";
import { formation } from "./formation";

// Les dates de la cohorte sont écrites deux fois : en ISO (compte à rebours, échéances) et en
// toutes lettres dans les textes. Ces tests vérifient qu'un changement de date n'en oublie aucune.

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

function dayMonth(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

function isSaturday(iso: string): boolean {
  return new Date(`${iso}T12:00:00Z`).getUTCDay() === 6;
}

function faqAnswer(question: string): string {
  return formation.faq.find((item) => item.q === question)?.a ?? "";
}

describe("dates de la cohorte", () => {
  it("démarre un samedi, et le libellé de démarrage reprend cette date", () => {
    expect(isSaturday(formation.startDate)).toBe(true);
    expect(formation.startLabel).toBe(`${dayMonth(formation.startDate)} ${formation.startDate.slice(0, 4)}`);
  });

  it("fait payer le premier versement le jour du démarrage", () => {
    expect(formation.installments[0].dueDate).toBe(formation.startDate);
  });

  it("annonce chaque échéance à la date où elle tombe, un samedi", () => {
    for (const installment of formation.installments) {
      expect(isSaturday(installment.dueDate)).toBe(true);
      expect(installment.due).toContain(dayMonth(installment.dueDate));
    }
  });

  it("annonce un total qui comprend la préinscription et les versements", () => {
    const sum = formation.registrationFee + formation.installments.reduce((total, i) => total + i.amount, 0);
    expect(sum).toBe(formation.totalPrice);
  });

  it("reprend les mêmes montants dans la foire aux questions", () => {
    // Les montants sont écrits avec des espaces insécables : on les compare sans espaces.
    const answer = faqAnswer("Comment se paie le reste de la formation ?").replace(/[\s  ]/g, "");
    for (const amount of [formation.totalPrice, formation.registrationFee, ...formation.installments.map((i) => i.amount)]) {
      expect(answer).toContain(`${amount}F`);
    }
  });

  it("annonce que l'adresse du lieu est donnée une fois la préinscription réglée", () => {
    expect(faqAnswer("Où se déroule la formation ?")).toContain("dès que ta préinscription est réglée");
  });

  it("reprend les mêmes dates dans la foire aux questions", () => {
    expect(faqAnswer("Quels sont les jours et les horaires ?")).toContain(dayMonth(formation.startDate));
    for (const installment of formation.installments.slice(1)) {
      expect(faqAnswer("Comment se paie le reste de la formation ?")).toContain(dayMonth(installment.dueDate));
    }
  });
});
