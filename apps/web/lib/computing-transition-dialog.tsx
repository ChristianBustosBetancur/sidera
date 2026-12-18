"use client";

import { useState } from "react";
import type { AcademicRecords } from "@sidera/curriculum-engine";
import { academicCourseName, historicalComputing, programs } from "./programs";
import { ModalShell } from "./dialog-shell";
import { previewComputingTransition, transitionDualConflicts, transitionProgress } from "./computing-transition";
import styles from "./trajectory-change-dialog.module.css";

export function ComputingTransitionDialog({ records, onCancel, onConfirm }: {
  records: AcademicRecords; onCancel: () => void; onConfirm: (next: AcademicRecords) => Promise<boolean>;
}) {
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const preview = previewComputingTransition(records, choices);
  const dualConflicts = transitionDualConflicts(preview.next);
  const current = programs[0]!;
  const before = transitionProgress(records.plans[historicalComputing.snapshot.planVersion.id]!, historicalComputing);
  const after = transitionProgress(preview.next.plans[current.snapshot.planVersion.id]!, current);
  return <ModalShell programId="computing" labelledBy="transition-title" onCancel={saving ? () => {} : onCancel}>
    <h2 id="transition-title">Actualizar el simulador al Acuerdo 0011 de 2026</h2>
    <p>El historial de 2024 se conserva. Esta elección solo actualiza tu seguimiento personal en Sidera.</p>
    {preview.questions.map(q => <p key={q.key}><label>{q.label} <select value={choices[q.key] ?? (q.required ? "" : q.options[0])}
      onChange={event => setChoices({ ...choices, [q.key]: event.target.value })}>
      {q.required && <option value="">Elegir</option>}
      {q.options.map(option => <option key={option}>{option}</option>)}
    </select></label></p>)}
    {preview.transfers.length > 0 && <><h3>De Libre Elección al catálogo</h3><ul>{preview.transfers.map((item, index) => <li key={index}>{item}</li>)}</ul></>}
    {dualConflicts.length > 0 && <>
      <h3>Estados distintos en Doble Titulación</h3>
      <p>La transición conserva los estados y los hechos compartidos. Puedes revisarlos en el seguimiento de cada plan.</p>
      <ul>{dualConflicts.map(id => <li key={id}>{academicCourseName(id)}</li>)}</ul>
    </>}
    <table><caption>Vista previa en créditos</caption><thead><tr><th>Progreso</th><th>2024</th><th>2026</th></tr></thead>
      <tbody>{[
        ["Aprobados estimados", before.satisfiedCredits, after.satisfiedCredits],
        ["Proyección con materias en curso", before.projectedSatisfiedCredits, after.projectedSatisfiedCredits],
        ...current.snapshot.components.slice(0, 2).map((component, i) => [component.name, before.progress.components[i]?.satisfiedCredits, after.progress.components[i]?.satisfiedCredits]),
        ["Libre Elección estimada", before.freeChoice.estimatedCredits, after.freeChoice.estimatedCredits],
      ].map(([label, a, b]) => <tr key={label}><th scope="row">{label}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
    {failed && <p role="alert">No se pudo guardar. Recarga para consultar el historial guardado antes de reintentar.</p>}
    <div className={styles.actions}><button disabled={saving} onClick={onCancel}>Seguir en 2024</button>
      <button disabled={!preview.ready || saving} onClick={async () => {
        setSaving(true);
        if (!await onConfirm(preview.next)) { setFailed(true); setSaving(false); }
      }}>Aplicar transición</button></div>
  </ModalShell>;
}
