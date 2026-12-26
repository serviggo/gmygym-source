// Small pieces the admin cockpit's sections share (views/AdminCockpit.jsx, AdminCockpitAI.jsx).

/** A stat tile: a label, the number in text ink, and a line under it (`dir`: 'up' | 'down' marks it). */
export const Tile = ({ label, value, sub, dir }) => <div className="cpt-tile"><span>{label}</span><b>{value}</b>{sub ? <i className={dir || ''}>{sub}</i> : null}</div>

/** A desktop select. `options`: values, or [value, label] pairs. */
export const Select = ({ value, onChange, options, label, className = '' }) => <select className={'cpt-sel ' + className} value={value} aria-label={label} onChange={e => onChange(e.target.value)}>
  {options.map(o => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
</select>
