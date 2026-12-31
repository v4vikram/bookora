import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CharacterLab } from '@/components/ramayan/CharacterLab'
import { characters, getCharacter } from '@/components/ramayan/characters'

type Props = { params: Promise<{ id: string }> }

export const dynamicParams = false
export const generateStaticParams = () => characters.map((c) => ({ id: c.id }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCharacter((await params).id)
  return { title: c ? `${c.name} · character test` : 'Character', robots: { index: false, follow: false } }
}

export default async function CharacterPage({ params }: Props) {
  const { id } = await params
  if (!getCharacter(id)) notFound()
  return <CharacterLab id={id} />
}
