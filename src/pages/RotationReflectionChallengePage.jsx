import { Link } from 'react-router-dom'
import SectionHead from '../SectionHead'
import RotationReflectionGame from '../tools/rotation-reflection-challenge/RotationReflectionGame.jsx'
import { usePage } from '../usePage'

export default function RotationReflectionChallengePage() {
  usePage('Rotation / Reflection Challenge')
  return (
    <section className="section">
      <div className="container">
        <Link to="/tools" className="back-link">← All tools</Link>
        <SectionHead
          kicker="Tools"
          title="Rotation / Reflection Challenge"
          sub="Pick reflections or rotations, drag each vertex of the image to where you think it lands, then press Check to watch the transformation. Get five in a row to earn a badge."
        />
        <RotationReflectionGame />
      </div>
    </section>
  )
}
