import { Link } from 'react-router-dom'
import SectionHead from '../SectionHead'
import NameThatTransformationGame from '../tools/name-that-transformation/NameThatTransformationGame.jsx'
import { usePage } from '../usePage'

export default function NameThatTransformationPage() {
  usePage('Name That Transformation')
  return (
    <section className="section">
      <div className="container">
        <Link to="/tools" className="back-link">← All tools</Link>
        <SectionHead
          kicker="Tools"
          title="Name That Transformation"
          sub="Look at a triangle and its image, figure out which transformations moved it there, and drag them into order. Then watch your transformations play out. Get five in a row to earn a badge."
        />
        <NameThatTransformationGame />
      </div>
    </section>
  )
}
