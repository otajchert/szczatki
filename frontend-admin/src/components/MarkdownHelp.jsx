// cheat sheet next to the description field
export default function MarkdownHelp() {
  return (
    <aside className="md-help" id="md-hint">
      <h3>Formatowanie opisu</h3>
      <table>
        <thead>
          <tr>
            <th>Wpisz</th>
            <th>Na stronie</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>**pogrubienie**</code>
            </td>
            <td>
              <strong>pogrubienie</strong>
            </td>
          </tr>
          <tr>
            <td>
              <code>*kursywa*</code>
            </td>
            <td>
              <em>kursywa</em>
            </td>
          </tr>
          <tr>
            <td>
              <code>[nasz Instagram](https://instagram.com/szczatki)</code>
            </td>
            <td>
              <span className="fake-link">nasz Instagram</span>
            </td>
          </tr>
          <tr>
            <td>
              <code>
                - pierwszy
                <br />- drugi
              </code>
            </td>
            <td>
              <ul>
                <li>pierwszy</li>
                <li>drugi</li>
              </ul>
            </td>
          </tr>
          <tr>
            <td>
              <code>
                Pierwszy akapit.
                <br />
                tekst.
                <br />
                <br />
                Drugi akapit.
              </code>
            </td>
            <td>
              <p>Pierwszy akapit.tekst.</p>
              <p>Drugi akapit.</p>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="hint">Żeby na stronie zobaczyć tekst od nowej linii trzeba wcisnąć enter 2 razy (a nie 1 raz).</p>
    </aside>
  )
}
