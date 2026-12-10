import ReactMarkdown, { defaultUrlTransform } from 'react-markdown'

// http, https, mailto and relative links only, anything else loses its href
function safeUrl(url) {
  const ok = defaultUrlTransform(url)
  return ok && !/^(ircs?|xmpp):/i.test(ok) ? ok : undefined
}

// raw html stays plain text (no rehype-raw), no images in texts
export default function Markdown({ text }) {
  return (
    <ReactMarkdown urlTransform={safeUrl} disallowedElements={['img']}>
      {text}
    </ReactMarkdown>
  )
}
