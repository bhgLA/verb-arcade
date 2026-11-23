import { version } from '../../package.json'
import { textos } from '../textos.js'

// Pie con los créditos, una línea discreta. Solo en la portada y en el Ranking.
export default function Creditos({ className = '' }) {
  return (
    <footer className={`creditos ${className}`}>
      <p className="creditos__linea">
        <img
          className="creditos__logo"
          src={`${import.meta.env.BASE_URL}favicon.svg`}
          alt=""
          aria-hidden="true"
          width="13"
          height="13"
        />
        {textos.creditos(version)}
      </p>
    </footer>
  )
}
