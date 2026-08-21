import { useEffect, useState } from 'react'
import { peopleRepo } from '../data/db'
import { todayISO, uid } from '../domain/money'
import {
  ACTIVITY_LEVELS,
  ageOn,
  bmi,
  cmToFeetInches,
  dailyEnergy,
  feetInchesToCm,
  kgToLb,
  lbToKg,
  readBmi,
  restingEnergy,
  type ActivityLevel,
  type Person,
  type Sex,
} from '../domain/health'

interface Props {
  onToast: (message: string) => void
  onBack: () => void
}

const BLANK: Omit<Person, 'id' | 'updatedAt'> = {
  name: '',
  dateOfBirth: '',
  heightCm: 0,
  weightKg: 0,
  sex: 'unspecified',
  activity: 'light',
  note: '',
}

export function FamilyScreen({ onToast, onBack }: Props) {
  const [people, setPeople] = useState<Person[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ ...BLANK })
  const [metric, setMetric] = useState(true)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    void peopleRepo.all().then((all) => setPeople(all.sort((a, b) => a.name.localeCompare(b.name))))
  }, [])

  function startAdd() {
    setDraft({ ...BLANK })
    setEditing(null)
    setAdding(true)
  }

  function startEdit(person: Person) {
    setDraft({ ...person })
    setEditing(person.id)
    setAdding(true)
  }

  async function save() {
    if (!draft.name.trim()) return
    const person: Person = {
      ...draft,
      name: draft.name.trim(),
      id: editing ?? uid(),
      updatedAt: Date.now(),
    }
    await peopleRepo.put(person)
    setPeople((current) =>
      [...current.filter((item) => item.id !== person.id), person].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    )
    setAdding(false)
    setEditing(null)
    onToast(`Saved ${person.name}`)
  }

  async function remove(id: string) {
    await peopleRepo.remove(id)
    setPeople((current) => current.filter((item) => item.id !== id))
    onToast('Removed')
  }

  const today = todayISO()

  if (adding) {
    const feet = cmToFeetInches(draft.heightCm || 0)
    return (
      <div className="screen">
        <div className="card">
          <h2>{editing ? 'Edit person' : 'Add a person'}</h2>

          <label className="field">
            <span>Name</span>
            <input
              value={draft.name}
              autoCapitalize="words"
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            />
          </label>

          <label className="field">
            <span>Date of birth</span>
            <input
              type="date"
              max={today}
              value={draft.dateOfBirth}
              onChange={(event) => setDraft({ ...draft, dateOfBirth: event.target.value })}
            />
          </label>

          <div className="segmented" role="group" aria-label="Units">
            <button type="button" aria-pressed={metric} onClick={() => setMetric(true)}>
              Metric (cm / kg)
            </button>
            <button type="button" aria-pressed={!metric} onClick={() => setMetric(false)}>
              Imperial (ft / lb)
            </button>
          </div>

          {metric ? (
            <div className="row">
              <label className="field">
                <span>Height (cm)</span>
                <input
                  inputMode="decimal"
                  value={draft.heightCm || ''}
                  onChange={(event) =>
                    setDraft({ ...draft, heightCm: Number(event.target.value) || 0 })
                  }
                />
              </label>
              <label className="field">
                <span>Weight (kg)</span>
                <input
                  inputMode="decimal"
                  value={draft.weightKg || ''}
                  onChange={(event) =>
                    setDraft({ ...draft, weightKg: Number(event.target.value) || 0 })
                  }
                />
              </label>
            </div>
          ) : (
            <>
              <div className="row">
                <label className="field">
                  <span>Height (feet)</span>
                  <input
                    inputMode="numeric"
                    value={feet.feet || ''}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        heightCm: feetInchesToCm(Number(event.target.value) || 0, feet.inches),
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Inches</span>
                  <input
                    inputMode="numeric"
                    value={feet.inches || ''}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        heightCm: feetInchesToCm(feet.feet, Number(event.target.value) || 0),
                      })
                    }
                  />
                </label>
              </div>
              <label className="field">
                <span>Weight (lb)</span>
                <input
                  inputMode="decimal"
                  value={draft.weightKg ? kgToLb(draft.weightKg) : ''}
                  onChange={(event) =>
                    setDraft({ ...draft, weightKg: lbToKg(Number(event.target.value) || 0) })
                  }
                />
              </label>
            </>
          )}

          <label className="field">
            <span>Sex — used by the calorie equation</span>
            <select
              value={draft.sex}
              onChange={(event) => setDraft({ ...draft, sex: event.target.value as Sex })}
            >
              <option value="unspecified">Prefer not to say (skips the estimate)</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>

          <label className="field">
            <span>Activity level</span>
            <select
              value={draft.activity}
              onChange={(event) =>
                setDraft({ ...draft, activity: event.target.value as ActivityLevel })
              }
            >
              {ACTIVITY_LEVELS.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.label} — {level.hint}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Note (optional)</span>
            <input
              value={draft.note}
              placeholder="e.g. allergies, anything to remember"
              onChange={(event) => setDraft({ ...draft, note: event.target.value })}
            />
          </label>

          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setAdding(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={!draft.name.trim()}
              onClick={save}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <div className="card">
        <h2>Household</h2>
        <p className="tiny warn-note" style={{ marginTop: 0 }}>
          <b>Estimates from standard formulas, not medical advice.</b> BMI is a rough screen and
          a calorie figure is a population average — neither knows anything about you. For
          anyone managing diabetes or another condition, targets should come from a doctor or
          registered dietitian.
        </p>
        <p className="tiny muted" style={{ marginBottom: 0 }}>
          These details stay on this phone, like everything else in the app. They are included
          in a backup file, so keep backups somewhere private.
        </p>
      </div>

      {people.length === 0 ? (
        <div className="empty">
          <div className="big">👨‍👩‍👧</div>
          <p>No one added yet.</p>
        </div>
      ) : (
        people.map((person) => {
          const age = ageOn(person.dateOfBirth, today)
          const value = bmi(person.heightCm, person.weightKg)
          const reading = value === null ? null : readBmi(value, age)
          const resting = restingEnergy(person, age)
          const daily = dailyEnergy(person, age)

          return (
            <div className="card" key={person.id}>
              <div className="spread" style={{ marginBottom: 10 }}>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 17, fontWeight: 650 }}>
                    {person.name}
                  </span>
                  <span className="tiny muted">
                    {age !== null ? `${age} years` : 'No date of birth'}
                    {person.heightCm ? ` · ${person.heightCm} cm` : ''}
                    {person.weightKg ? ` · ${person.weightKg} kg` : ''}
                  </span>
                </span>
                <div className="chips">
                  <button type="button" className="chip" onClick={() => startEdit(person)}>
                    Edit
                  </button>
                  <button type="button" className="chip" onClick={() => void remove(person.id)}>
                    Remove
                  </button>
                </div>
              </div>

              {reading ? (
                <>
                  <div className="taxgrid" style={{ marginBottom: 10 }}>
                    <span className="k">BMI</span>
                    <span className="v">
                      {reading.value}
                      {reading.category ? (
                        <span className={`pill ${reading.tone === 'good' ? 'good' : 'warn'}`} style={{ marginLeft: 8 }}>
                          {reading.category}
                        </span>
                      ) : (
                        <span className="pill" style={{ marginLeft: 8 }}>
                          see note
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="tiny muted">{reading.note}</p>
                </>
              ) : (
                <p className="tiny muted">Add height and weight to see a BMI.</p>
              )}

              {daily !== null ? (
                <div className="taxgrid" style={{ marginTop: 6 }}>
                  <span className="k">Resting energy</span>
                  <span className="v">{resting?.toLocaleString('en-CA')} kcal/day</span>
                  <span className="k">
                    With {ACTIVITY_LEVELS.find((l) => l.id === person.activity)?.label.toLowerCase()}
                  </span>
                  <span className="v total">{daily.toLocaleString('en-CA')} kcal/day</span>
                </div>
              ) : (
                <p className="tiny muted" style={{ marginBottom: 0 }}>
                  {person.sex === 'unspecified'
                    ? 'The Mifflin-St Jeor equation needs a sex term, so no calorie estimate is shown. That is a limit of the equation, not a judgement.'
                    : 'Add a date of birth, height and weight for a calorie estimate.'}
                </p>
              )}

              {daily !== null && age !== null && age < 18 && (
                <p className="tiny warn-note" style={{ marginTop: 10, marginBottom: 0 }}>
                  This equation was built for adults. Children's energy needs change with growth
                  and should be set by a paediatrician or dietitian.
                </p>
              )}

              {person.note && (
                <p className="tiny muted" style={{ marginTop: 10, marginBottom: 0 }}>
                  {person.note}
                </p>
              )}
            </div>
          )
        })
      )}

      <button type="button" className="btn primary block" onClick={startAdd}>
        + Add a person
      </button>

      <button type="button" className="btn ghost block" style={{ marginTop: 10 }} onClick={onBack}>
        Back
      </button>
    </div>
  )
}
