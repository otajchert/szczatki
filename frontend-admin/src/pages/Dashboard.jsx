export default function Dashboard({ user }) {
  return (
    <>
      <h1>Siema, {user.split('@')[0]}</h1>
      {/* TODO links to works, events, backup status */}
    </>
  )
}
