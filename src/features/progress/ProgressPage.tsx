import {useOpenSetActivity,projectNative} from "../../domain/opensetActivity";
import { OpenSetHistory } from "./OpenSetHistory";
import { fmtNumber } from "../../components/TrendChart";
import { type Occurrence, occurrenceStatuses } from "../../domain/calendar";
import { TrainingIcon } from "../../components/TrainingIcon";
import type { Data } from "../../domain/data";
import { fmt } from "../../domain/date";
import {recentWeeks} from "../../domain/progress";
import {NativeExerciseProgress} from "./NativeExerciseProgress";
import { BodyProgress } from "./BodyProgress";

type Props = {
  data: Data;
  date: string;
  write: (update: (data: Data) => Data) => Promise<boolean>;
  onActivity:(entry:Occurrence)=>void;
};
export function ProgressPage({ data, date, write, onActivity }: Props) {
  const native=useOpenSetActivity();
  const weeks = recentWeeks(data, date,native.occurrences);
  const firstDate=data.events.reduce((min,event)=>[event.date,...Object.values(event.overrides??{}).map(o=>o.date??event.date)].reduce((a,b)=>a<b?a:b,min),date);
  const activityHistory=projectNative(data,native.occurrences,firstDate,date).filter(e=>e.event&&!e.session&&!e.openSetExecutionId&&(e.date<date||e.status==="completed"||e.status==="cancelled")).reverse();

  return (
    <section className="page-section progress-page">
      <h1>Progres</h1>{native.error&&<p role="status">Historii OpenSet nelze načíst.</p>}<OpenSetHistory runs={native.runs}/>
      <article className="panel"><h2>Historie sportovních aktivit</h2>{!activityHistory.length&&<p className="muted">Zatím bez záznamů.</p>}{activityHistory.map(entry=><div className="history-card" key={entry.id}><TrainingIcon kind={entry.kind}/><div><b>{entry.title}</b><small>{fmt(entry.date)} · {entry.status==="planned"||entry.status==="confirmed"?"Čeká na doplnění":occurrenceStatuses[entry.status]}</small>{entry.actualDurationMin!==undefined&&<small>{entry.actualDurationMin} min · RPE {entry.actualRpe??"–"}</small>}</div><button className="text-button" onClick={()=>onActivity(entry)}>{entry.status==="planned"||entry.status==="confirmed"?"Doplnit":"Upravit"}</button></div>)}</article>
      <NativeExerciseProgress runs={native.runs}/>
      <article className="panel">
        <h2>Aktivity po týdnech</h2>
        <ul className="dashboard-list">
          {weeks.map((week) => (
            <li key={week.start}>
              <b>
                {fmt(week.start)} – {fmt(week.end)}
              </b>
              <small>
                {week.count} uložených aktivit · z toho {week.strength} silových
                {week.totalMinutes !== undefined &&
                  ` · ${fmtNumber(week.totalMinutes)} min z ${week.measured} aktivit`}
              </small>
            </li>
          ))}
        </ul>
      </article>
      <BodyProgress data={data} date={date} write={write} />
    </section>
  );
}
