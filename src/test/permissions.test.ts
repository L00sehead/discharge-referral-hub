import { afterEach, describe, expect, it } from "vitest";
import { generateReferrals } from "@/data/generate";
import { store } from "@/data/store";
import { QUEUE_INFO, canPickUp, pickUp, queueOf } from "@/domain/workflow";
import { DEFAULTS, fieldAccess, permissions, withField, canView, withHome, withNewRole, withoutRole, withPickUp, withQueueAccess } from "@/lib/permissions";

const waiting = (queue: string) => { const r = generateReferrals(Date.now()).find((x) => queueOf(x) === queue && x.pickedUp === null); if (!r) throw new Error("no referral"); return r; };

describe("role settings", () => {
  afterEach(() => permissions.reset());

  it("start as the supplied rules: only a care coordinator picks up from pre-triage", () => {
    expect(QUEUE_INFO["Pre-triage"].roles).toEqual(["Care coordinator"]);
    expect(canPickUp(waiting("Pre-triage"), "Admin")).toBe(false);
  });
  it("view only stops a role picking up, with the rule's own message", () => {
    permissions.set(withPickUp(DEFAULTS, "Care coordinator", "Pre-triage", false));
    expect(() => pickUp(waiting("Pre-triage"), store.actor("Care coordinator"), Date.now())).toThrow("A care coordinator can't pick up from this queue.");
  });
  it("a new role views everything, picks up nothing, then picks up where it is allowed", () => {
    const added = withNewRole(DEFAULTS, { name: "Discharge nurse", person: "Sam Example", home: "Triage" });
    permissions.set(added);
    const r = waiting("Triage");
    expect(canPickUp(r, "Discharge nurse")).toBe(false);
    permissions.set(withPickUp(added, "Discharge nurse", "Triage", true));
    expect(pickUp(r, store.actor("Discharge nurse"), 5).pickedUp).toEqual({ name: "Sam Example", role: "Discharge nurse", at: 5 });
  });
  it("refuses a second role with the same name, and won't remove a starting role", () => {
    expect(() => withNewRole(DEFAULTS, { name: "admin", person: "A B", home: "Triage" })).toThrow("already a role");
    expect(() => withoutRole(DEFAULTS, "Admin")).toThrow();
  });
  it("cannot view hides a queue from one role and stops it picking up there, but never its own queue", () => {
    const next = withQueueAccess(DEFAULTS, "Band 6 practitioner", "Triage", "view");
    const hidden = withQueueAccess(withHome(next, "Band 6 practitioner", "Escalated"), "Band 6 practitioner", "Triage", "none");
    permissions.set(hidden);
    expect(canView(hidden, "Band 6 practitioner", "Triage")).toBe(false);
    expect(canView(hidden, "Shift lead", "Triage")).toBe(true);
    expect(canPickUp(waiting("Triage"), "Band 6 practitioner")).toBe(false);
    expect(() => withQueueAccess(DEFAULTS, "Care coordinator", "Pre-triage", "none")).toThrow("own queue");
    expect(() => withHome(hidden, "Band 6 practitioner", "Triage")).toThrow("can't view");
  });
  it("fields can be edited unless set otherwise, one role at a time", () => {
    const next = withField(DEFAULTS, "Admin", "close.Destination", "read");
    expect(fieldAccess(next, "Admin", "close.Destination")).toBe("read");
    expect(fieldAccess(next, "Shift lead", "close.Destination")).toBe("edit");
    expect(fieldAccess(withField(next, "Admin", "close.Destination", "edit"), "Admin", "close.Destination")).toBe("edit");
  });
});
