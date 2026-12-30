import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="home lost">
      <h1>Ye kahani nahi mili</h1>
      <Link href="/" className="btn">Saari kahaniyan dekho</Link>
    </main>
  )
}
