import { version } from '../../package.json'
import { textos } from '../textos.js'

const c = textos.creditos

// Pie con los créditos. Solo en la portada y en el Ranking.
// compacto: las tres frases en una línea, para que el top 20 siga cabiendo a 1366×768.
export default function Creditos({ compacto = false, className = '' }) {
  const logo = (
    <img
      className="creditos__logo"
      src={`${import.meta.env.BASE_URL}favicon.svg`}
      alt=""
      aria-hidden="true"
      width="20"
      height="20"
    />
  )
  const primera = c.linea1(version)

  return (
    <footer className={`creditos ${compacto ? 'creditos--compacto' : ''} ${className}`}>
      {compacto ? (
        <p className="creditos__linea">
          {logo}
          {`${primera} · ${c.linea2} · ${c.linea3}`}
        </p>
      ) : (
        <>
          <p className="creditos__linea">
            {logo}
            {primera}
          </p>
          <p className="creditos__linea">{c.linea2}</p>
          <p className="creditos__linea">{c.linea3}</p>
        </>
      )}
    </footer>
  )
}
