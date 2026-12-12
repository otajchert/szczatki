import { lazy, Suspense } from 'react'

// react-markdown is big: loaded only by pages that show a text
const MarkdownText = lazy(() => import('./MarkdownText.jsx'))

export default function Markdown({ text }) {
  return (
    <Suspense fallback={null}>
      <MarkdownText text={text} />
    </Suspense>
  )
}
