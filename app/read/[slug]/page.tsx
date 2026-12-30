import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Reader } from '@/components/Reader'
import { books, getBook } from '@/content/books'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => books.map((b) => ({ slug: b.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = getBook((await params).slug)
  return b ? { title: b.title, description: b.summary, openGraph: { title: b.title, description: b.summary, images: [b.cover] } } : {}
}

export default async function ReadPage({ params }: Props) {
  const { slug } = await params
  if (!getBook(slug)) notFound()
  return <Reader slug={slug} />
}
