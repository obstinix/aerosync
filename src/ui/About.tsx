import type { Picture } from './Stage.tsx';

const KINDS = [['full', 'Full', 'Everything, for most computers.'], ['light', 'Light', 'The same film with fewer details, for phones and slower laptops.'], ['still', 'Still', 'Flights drawn over finished pictures. Works without WebGL.']] as const;
/** The last part of How it works: the quality of the picture, the sources and their licences. */
export const About = ({ picture }: { picture: Picture }) => <>
  <h3>Picture</h3>
  <div className="kinds" role="radiogroup" aria-label="Picture">{KINDS.map(([q, name, text]) => <button key={q} type="button" role="radio" aria-checked={picture.quality === q} onClick={() => picture.set(q)}><b>{name}</b><span>{text}</span></button>)}</div>
  <p className="note">{picture.automatic ? 'Chosen for you by how quickly this device draws.' : <>Chosen by you. <button type="button" className="plain" onClick={() => picture.set(null)}>Choose for me</button></>}</p>
  <h3>Sources</h3>
  <p>Flights: position reports from <a href="https://www.adsb.lol/">adsb.lol</a> and its contributors, under the <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>. The flight files on this site are a derived database under the same licence. Airports: <a href="https://ourairports.com/data/">OurAirports</a>. Routes: <a href="https://github.com/vradarserver/standing-data">Virtual Radar Server standing data</a>.</p>
  <p>Land: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>, heights raised to be seen from afar. City lights and ground: NASA Black Marble and Blue Marble. Coast: Natural Earth. Sunlight is worked out for the middle of December.</p>
  <p>AeroSync is a replay, is not connected to any airline, and is not for planning real flights. <a href="https://github.com/obstinix/aerosync">Source on GitHub</a></p>
</>;
