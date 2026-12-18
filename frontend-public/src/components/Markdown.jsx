import { lazy, Suspense } from 'react'

const MarkdownText = lazy(() => import('./MarkdownText.jsx'))

export default function Markdown({ text }) {
  return (
    <Suspense fallback={null}>
      <MarkdownText text={text} />
    </Suspense>
  )
}
