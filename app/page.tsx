import { Library } from '@/components/Library'

export default function Home() {
  return (
    <main className="home">
      <header className="top">
        <span className="logo">Kathalok</span>
      </header>
      <section className="intro">
        <h1>
          Kahaniyan jo <em>aankhon ke saamne</em> chalti hain
        </h1>
        <p>Padho, swipe karo, aur scene mein tap karke kahani aage badhao.</p>
      </section>
      <Library />
      <footer className="foot">© {new Date().getFullYear()} Kathalok</footer>
    </main>
  )
}
