import ReactMarkdown, { defaultUrlTransform } from 'react-markdown'

function safeUrl(url) {
  const ok = defaultUrlTransform(url)
  return ok && !/^(ircs?|xmpp):/i.test(ok) ? ok : undefined
}

export default function Markdown({ text }) {
  return (
    <ReactMarkdown urlTransform={safeUrl} disallowedElements={['img']}>
      {text}
    </ReactMarkdown>
  )
}
