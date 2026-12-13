import { chemin } from '../chemin'
import './logo.css'

export default function Logo() {
  return (
    <div className="logo" role="img" aria-label="Quiséo">
      <span aria-hidden="true">Quisé</span>
      <img src={chemin('favicon.svg')} alt="" />
    </div>
  )
}
