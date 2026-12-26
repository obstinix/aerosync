import { longDate, type Base } from '../data.ts';

const share = (a: number, b: number) => `${(100 * a / b).toFixed(1)}%`, n = (x: number) => x.toLocaleString('en-GB');

export function About({ base: { index, backtest: b, limits } }: { base: Base }) {
  const q = index.quality, a = q.airports;
  return <div className="prose">
    <h1>How it works</h1>
    <p className="lead">Aircraft broadcast where they are. Volunteers receive it and publish it. From one week of those reports, AeroSync rebuilt {n(q.flights)} flights by Indian airlines. The {index.days.length} complete days, from {longDate(index.days[0]!)}, can be replayed.</p>
    <h2>What carries a delay</h2>
    <p>An aircraft flies five or six times a day. It cannot leave before it has landed and been turned around, so a late arrival makes the next departure late unless the gap on the ground is long enough. The replay follows that rule for every aircraft.</p>
    <ul>
      <li>A closed airport has no takeoffs or landings. Flights going there wait on the ground until they can land after it reopens.</li>
      <li>After reopening, each airport handles at most as many flights in a quarter of an hour as it did in its busiest quarter hour of the week.</li>
      <li>The shortest turnaround is what the quickest tenth managed that week, from landing to takeoff. For an A320neo that is {limits.turn.A20N} minutes, for an ATR 72 it is {limits.turn.AT76}.</li>
      <li>With nothing changed, the replay returns the day exactly as it was flown.</li>
    </ul>
    <h2>Does it match reality?</h2>
    <p>Aircraft are late every day, so the rule can be tested. Turnaround times came from the first half of the week. The second half gave {n(b.lateBefore)} flights whose aircraft had left at least 15 minutes late on the flight before. “Late” is measured against the usual time of the same flight on other days, because no open timetable covers these flights.</p>
    <table><caption>Average error for the next departure</caption><tbody><tr><th scope="row">AeroSync</th><td className="n">{b.error.model} min</td></tr><tr><th scope="row">Assuming the same delay again</th><td className="n">{b.error.sameDelay} min</td></tr><tr><th scope="row">Assuming it leaves on time</th><td className="n">{b.error.onTime} min</td></tr></tbody></table>
    <p>Out of {n(b.pairs)} flights, the rule expected {b.flagged} to be 15 minutes late or more, and {b.flaggedRight} were ({share(b.flaggedRight, b.flagged)}). In all, {b.reallyLate} were that late. The rest had other causes, which this model does not know.</p>
    <h2>How complete are the flights?</h2>
    <ul>
      <li>{share(q.flights, q.stretches)} of the {n(q.stretches)} stretches flown under a flight number could be placed between two airports. The others are left out.</li>
      <li>Receivers cannot see the ground everywhere. An unseen end is worked out from <a href="https://github.com/vradarserver/standing-data">published routes</a>, the same flight on other days and the aircraft’s next appearance. When {n(a.hidden)} known ends were hidden as a test, {n(a.answered)} got an answer and {share(a.right, a.answered)} of those were right.</li>
      <li>Unseen takeoff times are {q.timing.takeoff.median_error} minutes off in the middle case and landings {q.timing.landing.median_error}. One in ten is off by more than {q.timing.takeoff.p90_error} and {q.timing.landing.p90_error} minutes.</li>
    </ul>
    <h2>What it leaves out</h2>
    <p>Crew hours, connecting passengers, spare aircraft, cancellations, diversions and foreign airlines are not in the data. Real airlines cancel and re-route on a bad day, so the true numbers would differ. The replay shows how far a delay can travel through the aircraft alone.</p>
    <h2>Sources</h2>
    <p>Position reports: <a href="https://github.com/adsblol/globe_history_2026">adsb.lol daily history</a>, Open Database License. Routes: <a href="https://github.com/vradarserver/standing-data">Virtual Radar Server standing data</a>, public domain. Airports: <a href="https://ourairports.com/data/">OurAirports</a>, public domain. The flight files on this site are a derived database under the same Open Database License.</p>
  </div>;
}
