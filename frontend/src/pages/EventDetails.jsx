import { Link, useParams } from 'react-router-dom'

function EventDetails() {
  const { id } = useParams()

  return (
    <section>
      <Link to="/events" className="text-sm text-indigo-600 hover:underline">
        &larr; Back to events
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Event #{id}</h1>
      <p className="mt-2 text-slate-600">Event details will appear here.</p>
    </section>
  )
}

export default EventDetails
