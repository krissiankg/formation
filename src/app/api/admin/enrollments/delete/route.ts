import { NextResponse } from "next/server";
import { canDeleteEnrollment } from "@/lib/programme/payments";
import { deleteEnrollment, getEnrollment } from "@/lib/store/enrollments";

/**
 * Supprime un inscrit qui n'a rien payé (préinscription jamais réglée malgré les relances).
 * Route protégée par le proxy admin (src/proxy.ts).
 */
export async function POST(request: Request) {
  try {
    const { id } = (await request.json()) as { id?: string };
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const enrollment = await getEnrollment(id);
    if (!enrollment) {
      return NextResponse.json({ error: "Inscrit introuvable" }, { status: 404 });
    }
    if (!canDeleteEnrollment(enrollment)) {
      return NextResponse.json(
        { error: "Cet inscrit a déjà payé : il ne peut pas être supprimé." },
        { status: 409 },
      );
    }

    await deleteEnrollment(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erreur POST /api/admin/enrollments/delete:", error);
    const message = error instanceof Error && error.message ? error.message : "Erreur serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
