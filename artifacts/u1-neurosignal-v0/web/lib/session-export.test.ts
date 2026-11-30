import { describe, expect, it } from "vitest";

import type { NeuroSignalPatient, NeuroSignalPatientContext } from "./mock";
import {
  SESSION_REVIEW_DISCLAIMER,
  SESSION_REVIEW_SCHEMA,
  SESSION_REVIEW_VERSION,
  buildSessionReviewExport,
  sessionReviewFileName
} from "./session-export";

const patient: NeuroSignalPatient = {
  id: "NS-001",
  baselineDays: 14,
  usableData: 92,
  lastSync: "12:34 PM",
  metrics: [
    { name: "Heart rate", value: "82 bpm", delta: "+1.8 SD", detail: "above personal baseline" }
  ],
  observations: ["No diagnostic label is generated. Review context with the patient."]
};

const context: NeuroSignalPatientContext = {
  sleepHours: "5.8 h",
  stressCheckIn: "7 / 10",
  medicationChange: "None reported"
};

describe("buildSessionReviewExport", () => {
  it("frames the session data with schema, version, and disclaimer", () => {
    const exported = buildSessionReviewExport(
      { patient, context },
      "2026-11-30T12:00:00.000Z"
    );

    expect(exported.schema).toBe(SESSION_REVIEW_SCHEMA);
    expect(exported.version).toBe(SESSION_REVIEW_VERSION);
    expect(exported.exportedAt).toBe("2026-11-30T12:00:00.000Z");
    expect(exported.disclaimer).toBe(SESSION_REVIEW_DISCLAIMER);
  });

  it("carries the full patient session data and context", () => {
    const exported = buildSessionReviewExport({ patient, context });

    expect(exported.patient).toEqual(patient);
    expect(exported.context).toEqual(context);
  });

  it("does not alias the caller's data objects", () => {
    const exported = buildSessionReviewExport({ patient, context });

    exported.patient.metrics.push({
      name: "EDA tonic",
      value: "1.91 µS",
      delta: "+2.1 SD",
      detail: "above personal baseline"
    });

    expect(patient.metrics).toHaveLength(1);
  });

  it("stamps exportedAt with the current time when omitted", () => {
    const before = new Date().toISOString();
    const exported = buildSessionReviewExport({ patient, context });

    expect(exported.exportedAt >= before).toBe(true);
    expect(() => new Date(exported.exportedAt).toISOString()).not.toThrow();
  });
});

describe("sessionReviewFileName", () => {
  it("names the file after the patient and export day", () => {
    expect(sessionReviewFileName("NS-001", "2026-11-30T12:00:00.000Z")).toBe(
      "neurosignal-session-review-NS-001-2026-11-30.json"
    );
  });
});
