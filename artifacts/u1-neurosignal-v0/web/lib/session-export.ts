import type { NeuroSignalPatient, NeuroSignalPatientContext } from "./mock";

export const SESSION_REVIEW_SCHEMA = "u1-neurosignal.session-review";
export const SESSION_REVIEW_VERSION = 1;

export const SESSION_REVIEW_DISCLAIMER =
  "Not for diagnosis, treatment selection, emergency detection, or autonomous clinical action. " +
  "Every summary must remain independently reviewable by a qualified professional.";

export interface SessionReviewExport {
  schema: typeof SESSION_REVIEW_SCHEMA;
  version: typeof SESSION_REVIEW_VERSION;
  exportedAt: string;
  patient: NeuroSignalPatient;
  context: NeuroSignalPatientContext;
  disclaimer: string;
}

export interface SessionReviewExportInput {
  patient: NeuroSignalPatient;
  context: NeuroSignalPatientContext;
}

export function buildSessionReviewExport(
  input: SessionReviewExportInput,
  exportedAt: string = new Date().toISOString()
): SessionReviewExport {
  return {
    schema: SESSION_REVIEW_SCHEMA,
    version: SESSION_REVIEW_VERSION,
    exportedAt,
    patient: structuredClone(input.patient),
    context: structuredClone(input.context),
    disclaimer: SESSION_REVIEW_DISCLAIMER
  };
}

export function sessionReviewFileName(patientId: string, exportedAt: string): string {
  const day = exportedAt.slice(0, 10);
  return `neurosignal-session-review-${patientId}-${day}.json`;
}

export function downloadSessionReviewJson(review: SessionReviewExport): void {
  const blob = new Blob([JSON.stringify(review, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = sessionReviewFileName(review.patient.id, review.exportedAt);
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke on a delay: revoking synchronously after click() can cancel the
  // download before the browser has started reading the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
