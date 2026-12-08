import { Link } from 'react-router-dom'
import SectionHead from '../SectionHead'
import DilationGame from '../tools/dilation-challenge/DilationGame.jsx'
import { usePage } from '../usePage'

export default function DilationChallengePage() {
  usePage('Dilation Challenge')
  return (
    <section className="section">
      <div className="container">
        <Link to="/tools" className="back-link">← All tools</Link>
        <SectionHead
          kicker="Tools"
          title="Dilation Challenge"
          sub="Pick dilations from the origin or from another point, drag the image's vertices to where you think they land, then press Check to watch the dilation. Get five in a row to earn a badge."
        />
        <DilationGame />
      </div>
    </section>
  )
}
