import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { InlineError, SelectField, TextField } from "@/components/form-fields";
import { store, useDemo } from "@/data/store";
import { QUEUES, type Queue } from "@/domain/types";
import { errorMessage } from "@/lib/format";
import { FIELD_SCREENS, fieldKey } from "@/lib/permission-fields";
import { ADMIN_ROLE, DEFAULTS, fieldAccess, permissions, usePermissions, withField, withHome, withNewRole, withoutRole, withPickUp, type FieldAccess, type Permissions } from "@/lib/permissions";

export const Route = createFileRoute("/roles")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Who can do what — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Who can do what — Care Transfer Hub demo" },
      { property: "og:description", content: "Who can do what — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const ACCESS: [FieldAccess, string][] = [["edit", "Edit"], ["read", "Read only"], ["hidden", "Not visible"]];
const accessName = (a: FieldAccess) => ACCESS.find(([key]) => key === a)?.[1] ?? "Edit";
const isQueue = (value: string): value is Queue => QUEUES.some((q) => q === value);
const isAccess = (value: string): value is FieldAccess => ACCESS.some(([key]) => key === value);

function Page() {
  const state = useDemo();
  const settings = usePermissions();
  const isAdmin = state.ready && state.role === ADMIN_ROLE;
  const [fieldRole, setFieldRole] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", person: "", home: "" });
  const [addError, setAddError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [restoring, setRestoring] = useState(false);
  const chosen = settings.roles.find((r) => r.name === (fieldRole ?? state.role)) ?? settings.roles[0];
  const save = (next: Permissions, message: string) => { permissions.set(next); setNote(message); };

  const add = (event: FormEvent) => {
    event.preventDefault();
    try {
      if (!isQueue(draft.home)) throw new Error("Choose the role's own queue.");
      save(withNewRole(settings, { name: draft.name, person: draft.person, home: draft.home }), `${draft.name.trim()} added. It can view every queue. Choose what it can pick up.`);
      setFieldRole(draft.name.trim());
      setDraft({ name: "", person: "", home: "" });
      setAddError(null);
    } catch (e) { setAddError(errorMessage(e)); }
  };
  const remove = (role: string) => {
    try { save(withoutRole(settings, role), `${role} removed.`); if (fieldRole === role) setFieldRole(null); } catch (e) { setNote(errorMessage(e)); }
  };

  return (
    <div className="content-page is-wide">
      <div>
        <h1>Who can do what</h1>
        <p className="lead">The roles, the queues each one picks up from, and what each one can do with every field. An admin can change all of it.</p>
      </div>
      <p className="source-note">The demo has no sign-in, so “Signed in as” in the top bar stands in for it. In the Power Apps version, single sign-on would say who the person is, and settings like these would say what their role can do.</p>
      {isAdmin ? (
        <div className="strip-row panel pickup-strip">
          <p>You are signed in as an admin, so you can change these settings. Changes apply straight away and are kept in this browser.</p>
          <button type="button" className="btn btn-secondary" disabled={settings === DEFAULTS} onClick={() => setRestoring(true)}>Restore the original settings</button>
        </div>
      ) : (
        <div className="strip-row panel pickup-strip">
          <p>Only an admin can change these settings.</p>
          <button type="button" className="btn btn-secondary" disabled={!state.ready} onClick={() => store.setRole(ADMIN_ROLE)}>Switch to admin</button>
        </div>
      )}
      <p role="status" className="settings-note">{note}</p>

      <section aria-labelledby="pickup-heading" className="lead-section">
        <h2 id="pickup-heading">Roles and queues</h2>
        <p className="queue-blurb">A referral has to be picked up before its form can be filled in. “View only” means the role can see the queue and open its referrals, but not pick them up.</p>
        <div className="panel roles-scroll" tabIndex={0} role="region" aria-label="Roles and queues table">
          <table className="data-table roles-table">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Own queue</th>
                {QUEUES.map((q) => <th key={q} scope="col">{q}</th>)}
              </tr>
            </thead>
            <tbody>
              {settings.roles.map((role) => (
                <tr key={role.name}>
                  <td data-label="Role">
                    <span className="why-lines">
                      <strong>{role.name}</strong>
                      <span className="cell-note">{role.person}{state.role === role.name ? ", signed in now" : ""}</span>
                      {isAdmin && !role.builtIn ? <button type="button" className="btn btn-quiet btn-small role-remove" onClick={() => remove(role.name)}>Remove<span className="visually-hidden"> {role.name}</span></button> : null}
                    </span>
                  </td>
                  <td data-label="Own queue">
                    {isAdmin ? (
                      <select className="cell-select" aria-label={`${role.name}: own queue`} value={role.home} onChange={(e) => { if (isQueue(e.target.value)) save(withHome(settings, role.name, e.target.value), `${role.name}: own queue is now ${e.target.value}.`); }}>
                        {QUEUES.map((q) => <option key={q} value={q}>{q}</option>)}
                      </select>
                    ) : role.home}
                  </td>
                  {QUEUES.map((q) => {
                    const can = role.pickUp.includes(q);
                    return (
                      <td key={q} data-label={q}>
                        {isAdmin ? (
                          <select className={`cell-select${can ? " is-on" : ""}`} aria-label={`${role.name}: ${q}`} value={can ? "pickup" : "view"} onChange={(e) => save(withPickUp(settings, role.name, q, e.target.value === "pickup"), `${role.name}: ${q} is now ${e.target.value === "pickup" ? "can pick up" : "view only"}.`)}>
                            <option value="pickup">Can pick up</option>
                            <option value="view">View only</option>
                          </select>
                        ) : <span className={can ? "can-yes" : "can-no"}>{can ? "Can pick up" : "View only"}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {isAdmin ? (
          <form noValidate onSubmit={add} className="panel section-panel work-form" aria-labelledby="add-heading">
            <h3 id="add-heading">Add a role</h3>
            <div className="field-grid">
              <TextField label="Role name" value={draft.name} onChange={(name) => setDraft((d) => ({ ...d, name }))} />
              <TextField label="Made-up person" hint="Who you are signed in as when you choose this role." value={draft.person} onChange={(person) => setDraft((d) => ({ ...d, person }))} />
              <SelectField label="Own queue" value={draft.home} placeholder="Choose a queue" options={QUEUES} onChange={(home) => setDraft((d) => ({ ...d, home }))} />
            </div>
            <div className="button-row"><button type="submit" className="btn btn-main">Add role</button></div>
            <InlineError message={addError} />
          </form>
        ) : null}
      </section>

      {chosen ? (
        <section aria-labelledby="fields-heading" className="lead-section">
          <h2 id="fields-heading">Fields on each screen</h2>
          <p className="queue-blurb">For one role at a time: whether each field can be edited, only read, or is not shown. Some fields have to be filled in before a form can be saved, so a role that can’t see or edit one of those can’t save that form.</p>
          <div className="field role-picker">
            <label htmlFor="field-role">Role</label>
            <select id="field-role" value={chosen.name} onChange={(e) => setFieldRole(e.target.value)}>
              {settings.roles.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
            </select>
          </div>
          <div className="field-screens">
            {FIELD_SCREENS.map((screen) => (
              <div key={screen.id} className="panel">
                <table className="data-table field-table">
                  <caption>{screen.name}</caption>
                  <thead><tr><th scope="col">Field</th><th scope="col">{chosen.name} can</th></tr></thead>
                  <tbody>
                    {screen.fields.map((label) => {
                      const key = fieldKey(screen.id, label), access = fieldAccess(settings, chosen.name, key);
                      return (
                        <tr key={key}>
                          <td data-label="Field">{label}</td>
                          <td data-label={`${chosen.name} can`}>
                            {isAdmin ? (
                              <select className={`cell-select is-${access}`} aria-label={`${screen.name}: ${label}`} value={access} onChange={(e) => { if (isAccess(e.target.value)) save(withField(settings, chosen.name, key, e.target.value), `${chosen.name}: ${label} on ${screen.name} is now ${accessName(e.target.value).toLowerCase()}.`); }}>
                                {ACCESS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                              </select>
                            ) : <span className={access === "edit" ? undefined : "can-no"}>{accessName(access)}</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="other-heading" className="lead-section">
        <h2 id="other-heading">What can’t be changed here</h2>
        <ul className="plain-list other-list">
          <li>Every role can open every screen. <Link to="/today">Today</Link>, <Link to="/insights">Insights</Link>, <Link to="/quick-wins">Quick wins</Link> and <Link to="/approach">The approach</Link> have nothing to edit.</li>
          <li>Only the person holding a referral can save its form. The person holding it, or the shift lead, can put it back in the queue.</li>
          <li>The roles the demo starts with can’t be removed, and only the Admin role can change these settings.</li>
        </ul>
      </section>
      <ConfirmDialog
        open={restoring}
        title="Restore the original settings?"
        body="This removes any roles you added and puts every queue and field setting back to how the demo started."
        confirmLabel="Restore the original settings"
        onConfirm={() => { setRestoring(false); setFieldRole(null); permissions.reset(); setNote("Original settings restored."); }}
        onCancel={() => setRestoring(false)}
      />
    </div>
  );
}
