import { readFile } from "node:fs/promises";
import path from "node:path";
import PatientView from "@/view/patient";

/** Patient ids come from demo.json at build time so static export can pre-render every patient page. */
export async function generateStaticParams() {
  try {
    const raw = await readFile(path.join(process.cwd(), "public", "data", "demo.json"), "utf8");
    const d = JSON.parse(raw) as { patients: { patient_id: string }[] };
    return d.patients.map((p) => ({ id: p.patient_id }));
  } catch {
    return [];
  }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PatientView id={id} />;
}
